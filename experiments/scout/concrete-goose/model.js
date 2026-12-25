import * as THREE from "three";

// Concrete porch goose. Built in millimetres, facing +Z, then turned and scaled.
// One 512 px texture, painted from each texel's place on the surface.

const TEX = 512;
const V = (x, y, z) => new THREE.Vector3(x, y, z);

// ---------- body, neck, head: [top z, top y, under z, under y, half width] ----------
const RINGS = [
  [-250, 341, -243, 321, 17], // tail tip
  [-200, 327, -184, 272, 46],
  [-145, 333, -119, 205, 85],
  [-75, 350, -50, 138, 109],
  [5, 355, 25, 111, 115],
  [52, 358, 108, 126, 111],
  [75, 374, 166, 177, 97],
  [90, 401, 186, 251, 73],
  [95, 437, 168, 320, 49],
  [91, 479, 151, 405, 34],
  [88, 525, 147, 490, 28.5],
  [95, 564, 150, 540, 31], // nape
  [113, 596, 167, 542, 37],
  [145, 608, 188, 547, 39],
  [175, 599, 198, 553, 31], // face
];
const BILL = [
  RINGS[14],
  [188, 589, 199, 556, 25],
  [212, 580, 215, 558, 23],
  [233, 574, 230, 556, 20], // broken off here
];
const SIDES = 12;

function ringPoints(r, flat = 1) {
  const [tz, ty, bz, by, w] = r;
  const c = V(0, (ty + by) / 2, (tz + bz) / 2);
  const a = V(0, (ty - by) / 2, (tz - bz) / 2);
  const pts = [];
  for (let i = 0; i <= SIDES; i++) {
    const th = Math.PI + (i % SIDES) * (Math.PI * 2 / SIDES); // seam underneath
    const s = Math.sin(th), co = Math.cos(th);
    const sx = Math.sign(s) * Math.pow(Math.abs(s), flat);
    const sc = Math.sign(co) * Math.pow(Math.abs(co), flat);
    pts.push(V(w * sx, c.y + a.y * sc, c.z + a.z * sc));
  }
  return pts;
}

// ---------- triangle store ----------
function Store() { this.t = []; }
Store.prototype.tri = function (p, uv, st, kind, group, hint) {
  if (hint) {
    const n = V(0, 0, 0).subVectors(p[1], p[0]).cross(V(0, 0, 0).subVectors(p[2], p[0]));
    if (n.dot(hint) < 0) { p = [p[0], p[2], p[1]]; uv = [uv[0], uv[2], uv[1]]; st = [st[0], st[2], st[1]]; }
  }
  this.t.push({ p, uv, st, kind, group });
};
Store.prototype.quad = function (p, uv, st, kind, group, hint) {
  this.tri([p[0], p[1], p[2]], [uv[0], uv[1], uv[2]], [st[0], st[1], st[2]], kind, group, hint);
  this.tri([p[0], p[2], p[3]], [uv[0], uv[2], uv[3]], [st[0], st[2], st[3]], kind, group, hint);
};
const faceN = (t) => V(0, 0, 0).subVectors(t.p[1], t.p[0]).cross(V(0, 0, 0).subVectors(t.p[2], t.p[0]));
const key = (p, g) => `${g}|${p.x.toFixed(2)},${p.y.toFixed(2)},${p.z.toFixed(2)}`;
function smooth(store) {
  const sum = new Map();
  for (const t of store.t) {
    const n = faceN(t).normalize();
    for (let i = 0; i < 3; i++) {
      const a = t.p[(i + 1) % 3].clone().sub(t.p[i]), b = t.p[(i + 2) % 3].clone().sub(t.p[i]);
      const k = key(t.p[i], t.group);
      if (!sum.has(k)) sum.set(k, V(0, 0, 0));
      sum.get(k).addScaledVector(n, a.angleTo(b) || 0.001);
    }
  }
  for (const t of store.t) t.n = t.p.map((p) => sum.get(key(p, t.group)).clone().normalize());
}

// rectangle of the atlas [x, y, w, h], local 0..1
const at = (r, u, v) => [r[0] + u * r[2], r[1] + v * r[3]];
const R = {
  body: [3, 3, 506, 290],
  bill: [3, 300, 180, 76],
  wingL: [190, 300, 154, 80], wingR: [352, 300, 154, 80],
  baseSide: [3, 386, 506, 36],
  baseTop: [3, 429, 104, 80], baseBottom: [113, 429, 70, 70],
  cloth: [190, 429, 190, 80],
  foot: [388, 429, 80, 80], leg: [474, 429, 34, 62],
  eye: [474, 497, 18, 12],
};

// ---------- geometry ----------
function build() {
  const goose = new Store(), bonnet = new Store();
  const rings = RINGS.map((r) => ringPoints(r));

  // smooth normals of the loft, used to lift the bonnet off the head
  const loft = new Store();
  for (let k = 0; k < rings.length - 1; k++)
    for (let i = 0; i < SIDES; i++) {
      const p = [rings[k][i], rings[k + 1][i], rings[k + 1][i + 1], rings[k][i + 1]];
      loft.quad(p, [[0, 0], [0, 0], [0, 0], [0, 0]], [[0, 0], [0, 0], [0, 0], [0, 0]], "x", 1);
    }
  smooth(loft);
  const nmap = new Map();
  for (const t of loft.t) t.p.forEach((p, i) => nmap.set(key(p, 1), t.n[i]));
  const lift = (k, i, d) => rings[k][i].clone().addScaledVector(nmap.get(key(rings[k][i], 1)), d);

  // ring i has theta = 180 + 30 i degrees
  const theta = (i) => 180 + 30 * i;
  const along = [0];
  for (let k = 1; k < RINGS.length; k++) {
    const m = (r) => [(r[0] + r[2]) / 2, (r[1] + r[3]) / 2];
    const a = m(RINGS[k - 1]), b = m(RINGS[k]);
    along.push(along[k - 1] + Math.hypot(b[0] - a[0], b[1] - a[1]));
  }
  const L = along[along.length - 1];

  // which head faces the bonnet replaces
  const covered = (k, i) => (k === 11 && i >= 2 && i < 10) || (k === 12 && i >= 3 && i < 9);
  const clothUV = (k, i) => at(R.cloth, 0.02 + (i / SIDES) * 0.6, 0.05 + (k - 11) * 0.28);
  const clothST = (k, i) => [(i - 6) * 19, (k - 11) * 34];
  const LIFT = 6.5;

  for (let k = 0; k < rings.length - 1; k++)
    for (let i = 0; i < SIDES; i++) {
      const c = [[k, i], [k + 1, i], [k + 1, i + 1], [k, i + 1]];
      if (covered(k, i)) {
        bonnet.quad(c.map(([a, b]) => lift(a, b, LIFT)), c.map(([a, b]) => clothUV(a, b)), c.map(([a, b]) => clothST(a, b)), "cloth", 2);
      } else {
        goose.quad(c.map(([a, b]) => rings[a][b]),
          c.map(([a, b]) => at(R.body, along[a] / L, b / SIDES)),
          c.map(([a, b]) => [a, theta(b)]), "body", 1);
      }
    }

  // tail end
  for (let j = 1; j < SIDES - 1; j++) {
    const ids = [0, j, j + 1];
    goose.tri(ids.map((i) => rings[0][i]), ids.map((i) => at(R.body, 0, i / SIDES)), ids.map((i) => [0, theta(i)]), "body", 1, V(0, 0, -1));
  }

  // the bonnet's thickness, round its edge
  const edge = (a, b, out, t) => {
    const p = [rings[a[0]][a[1]], rings[b[0]][b[1]], lift(b[0], b[1], LIFT), lift(a[0], a[1], LIFT)];
    const uv = [at(R.cloth, 0.02, t), at(R.cloth, 0.1, t), at(R.cloth, 0.1, t + 0.05), at(R.cloth, 0.02, t + 0.05)];
    bonnet.quad(p, uv, [[0, 0], [18, 0], [18, 5], [0, 5]], "hem", 3, out);
  };
  for (let i = 2; i < 10; i++) edge([11, i], [11, i + 1], V(0, -0.3, -1), 0.72);
  for (const i of [2, 9]) edge([12, i], [12, i + 1], V(0, 0, 1), 0.78);
  edge([11, 2], [12, 2], V(1 * Math.sign(rings[12][2].x), -1, 0), 0.84);
  edge([11, 10], [12, 10], V(Math.sign(rings[12][10].x), -1, 0), 0.84);
  edge([12, 3], [13, 3], V(Math.sign(rings[12][3].x), -1, 0), 0.84);
  edge([12, 9], [13, 9], V(Math.sign(rings[12][9].x), -1, 0), 0.84);
  for (let i = 3; i < 9; i++) edge([13, i], [13, i + 1], V(0, 0, 1), 0.9);

  // brim, torn on the near side (-x is i < 6)
  const inner = [], outer = [];
  const reach = [17, 23, 26, 27, 25, 23, 17], fwd = [8, 13, 17, 19, 17, 13, 8];
  const middle = V(0, (RINGS[13][1] + RINGS[13][3]) / 2, (RINGS[13][0] + RINGS[13][2]) / 2);
  for (let j = 0; j < 7; j++) {
    const p = lift(13, j + 3, LIFT);
    inner.push(p);
    outer.push(p.clone().addScaledVector(p.clone().sub(middle).normalize(), reach[j]).add(V(0, 0, fwd[j])));
  }
  // the tear: one bite out of the brim, and the flap beside it sags
  const tornAt = inner[2].x < 0 ? 2 : 4;
  for (let j = 0; j < 7; j++) {
    const i = j + 3;
    const p = inner[j];
    const radial = p.clone().sub(V(0, (RINGS[13][1] + RINGS[13][3]) / 2, (RINGS[13][0] + RINGS[13][2]) / 2)).normalize();
    outer[j] = p.clone().addScaledVector(radial, [17, 23, 26, 27, 25, 23, 17][j]).add(V(0, 0, [8, 13, 17, 19, 17, 13, 8][j]));
  }
  outer[tornAt] = inner[tornAt].clone().lerp(outer[tornAt], 0.18);
  const flap = tornAt === 2 ? 1 : 5;
  outer[flap].add(V(0, -14, 4));
  for (let j = 0; j < 6; j++) {
    const i = j + 3;
    const u0 = 0.02 + (i / SIDES) * 0.6, u1 = 0.02 + ((i + 1) / SIDES) * 0.6;
    bonnet.quad([inner[j], outer[j], outer[j + 1], inner[j + 1]],
      [at(R.cloth, u0, 0.61), at(R.cloth, u0, 0.69), at(R.cloth, u1, 0.69), at(R.cloth, u1, 0.61)],
      [[(i - 6) * 19, 68], [(i - 6) * 19, 92], [(i - 5) * 19, 92], [(i - 5) * 19, 68]], "brim", 4,
      inner[j].clone().add(inner[j + 1]).multiplyScalar(0.5).sub(V(0, 575, 150)));
  }

  // ribbons
  const ribbon = (pts, sides, t0, u, kind, hint) => {
    let s = t0;
    for (let k = 0; k < pts.length - 1; k++) {
      const len = pts[k].distanceTo(pts[k + 1]);
      const p = [
        pts[k].clone().sub(sides[k]), pts[k].clone().add(sides[k]),
        pts[k + 1].clone().add(sides[k + 1]), pts[k + 1].clone().sub(sides[k + 1]),
      ];
      const v0 = k / (pts.length - 1), v1 = (k + 1) / (pts.length - 1);
      bonnet.quad(p,
        [at(R.cloth, u, 0.05 + v0 * 0.9), at(R.cloth, u + 0.09, 0.05 + v0 * 0.9), at(R.cloth, u + 0.09, 0.05 + v1 * 0.9), at(R.cloth, u, 0.05 + v1 * 0.9)],
        [[0, s], [14, s], [14, s + len], [0, s + len]], kind, 5, hint);
      s += len;
    }
  };
  const knot = V(0, 531, 158);
  for (const s of [-1, 1]) {
    const pick = (k, a, b) => (Math.sign(rings[k][a].x) === s ? a : b);
    const q0 = lift(13, pick(13, 3, 9), 5.5);
    const q1 = lift(12, pick(12, 2, 10), 4.5);
    const q2 = lift(11, pick(11, 1, 11), 5);
    const q3 = knot.clone().add(V(s * 4, 1, -2));
    ribbon([q0, q1, q2, q3], [V(0, 0, 7), V(0, 1, 6.5), V(0, 5, 4), V(0, 6, 1)], 0, s < 0 ? 0.68 : 0.79, "tie",
      V(s, -0.3, 0.3));
  }
  // knot
  {
    const c = knot, hx = 10, hy = 8, hz = 8;
    const X = [V(c.x - hx, c.y, c.z), V(c.x + hx, c.y - 1, c.z)];
    const ringK = [V(c.x, c.y + hy, c.z), V(c.x, c.y, c.z + hz), V(c.x, c.y - hy, c.z), V(c.x, c.y, c.z - hz + 2)];
    for (let e = 0; e < 2; e++)
      for (let k = 0; k < 4; k++) {
        const p = [X[e], ringK[k], ringK[(k + 1) % 4]];
        const h = p[0].clone().add(p[1]).add(p[2]).multiplyScalar(1 / 3).sub(c);
        bonnet.tri(p, [at(R.cloth, 0.9, 0.1), at(R.cloth, 0.98, 0.2), at(R.cloth, 0.9, 0.3)], [[0, 0], [12, 8], [0, 16]], "knot", 6, h);
      }
  }
  // two frayed ends hanging in front of the neck
  ribbon([knot.clone().add(V(-3, -3, 3)), V(-13, 494, 160), V(-18, 455, 160)],
    [V(5, 1, 0), V(9, 0, 0), V(10, 3.5, 0)], 0, 0.68, "end", V(0, 0, 1));
  ribbon([knot.clone().add(V(3, -3, 3)), V(12, 505, 162), V(14, 480, 163)],
    [V(5, -1, 0), V(8, 0, 0), V(8.5, -3, 0)], 0, 0.79, "end", V(0, 0, 1));

  // bill
  const bill = BILL.map((r, k) => ringPoints(r, k ? 0.72 : 1));
  // a ragged, slanting break
  const jag = [-3, 1, -6, -2, 3, -1, 2, 5, -4, -1, -7, 0];
  for (let i = 0; i <= SIDES; i++) bill[3][i].z += jag[i % SIDES] * 1.1 - (bill[3][i].x > 0 ? 3 : 0);
  for (let k = 0; k < 3; k++)
    for (let i = 0; i < SIDES; i++) {
      const c = [[k, i], [k + 1, i], [k + 1, i + 1], [k, i + 1]];
      goose.quad(c.map(([a, b]) => bill[a][b]),
        c.map(([a, b]) => at(R.bill, (a / 3) * 0.7, b / SIDES)),
        c.map(([a, b]) => [a, theta(b)]), "bill", 7);
    }
  {
    const end = bill[3];
    const cuv = (p) => at(R.bill, 0.86 + p.x / 180, 0.5 - (p.y - 565) / 40);
    for (let j = 1; j < SIDES - 1; j++) {
      const ids = [0, j, j + 1];
      goose.tri(ids.map((i) => end[i]), ids.map((i) => cuv(end[i])), ids.map((i) => [3, 0]), "break", 8, V(0, 0, 1));
    }
  }

  // point on the side of the body at (z, y)
  const surfX = (z, y, s) => {
    let best = null;
    for (const t of loft.t) {
      const [a, b, c] = t.p;
      const d = (b.z - a.z) * (c.y - a.y) - (c.z - a.z) * (b.y - a.y);
      if (Math.abs(d) < 1e-6) continue;
      const v = ((z - a.z) * (c.y - a.y) - (c.z - a.z) * (y - a.y)) / d;
      const w = ((b.z - a.z) * (y - a.y) - (z - a.z) * (b.y - a.y)) / d;
      if (v < -1e-4 || w < -1e-4 || v + w > 1.0001) continue;
      const x = a.x + v * (b.x - a.x) + w * (c.x - a.x);
      if (best === null || x * s > best * s) best = x;
    }
    return best === null ? 0 : best;
  };

  // folded wings
  const O = [[97, 272], [80, 320], [32, 341], [-48, 337], [-128, 322], [-206, 318], [-150, 278], [-80, 229], [0, 202], [66, 222]];
  const I = [[52, 272, 17], [-24, 268, 23], [-108, 296, 17]];
  const T = [
    [0, 1, "a"], [1, 2, "a"], [2, "a", "b"], [2, 3, "b"], [3, "c", "b"], [3, 4, "c"], [4, 5, "c"],
    [5, 6, "c"], [6, "b", "c"], [6, "d", "b"], ["d", 7, "b"], [7, "e", "b"], ["e", 8, "b"], [8, "a", "b"], [8, 9, "a"], [9, 0, "a"],
  ];
  const M = { d: [-115, 253.5, 10], e: [-40, 213.5, 10] };
  for (const s of [-1, 1]) {
    const rect = s < 0 ? R.wingL : R.wingR;
    const pt = (id) => {
      // the lower edge stands a little proud, so the body never shows through it
      const [z, y, h] = typeof id === "number" ? [...O[id], id >= 6 ? 4.5 : 1.2] : id > "c" ? M[id] : I["abc".indexOf(id)];
      return { p: V(surfX(z, y, s) + s * h, y, z), uv: at(rect, (z + 220) / 325, (355 - y) / 150), st: [z, y] };
    };
    for (const t of T) {
      const q = t.map(pt);
      goose.tri(q.map((v) => v.p), q.map((v) => v.uv), q.map((v) => v.st), "wing", s < 0 ? 9 : 10, V(s, 0, 0));
    }
  }

  // eyes: small domes under a brow
  for (const s of [-1, 1]) {
    const k = 13;
    const i = Math.sign(rings[13][4].x) === s ? 4 : 8;
    const down = i === 4 ? 5 : 7;
    const c = rings[k][i].clone().lerp(rings[k + 1][i], 0.42).lerp(rings[k][down], 0.04);
    const n = nmap.get(key(rings[k][i], 1)).clone().add(nmap.get(key(rings[14][i], 1))).normalize();
    const f = V(0, 0, 1).addScaledVector(n, -n.z).normalize();
    const g = V(0, 0, 0).crossVectors(n, f).normalize();
    const base = [f.clone().multiplyScalar(11), g.clone().multiplyScalar(9), f.clone().multiplyScalar(-11), g.clone().multiplyScalar(-9)]
      .map((d) => c.clone().add(d).addScaledVector(n, -0.3));
    const apex = c.clone().addScaledVector(n, 4.5);
    const uvs = [[1, 0.5], [0.5, 0], [0, 0.5], [0.5, 1]];
    for (let j = 0; j < 4; j++) {
      const l = (j + 1) % 4;
      goose.tri([apex, base[j], base[l]], [at(R.eye, 0.5, 0.5), at(R.eye, ...uvs[j]), at(R.eye, ...uvs[l])],
        [[0, 0], [uvs[j][0] - 0.5, uvs[j][1] - 0.5], [uvs[l][0] - 0.5, uvs[l][1] - 0.5]], "eye", s < 0 ? 11 : 12, n);
    }
  }

  // oval base
  const oval = (rx, rz, y) => {
    const p = [];
    for (let i = 0; i <= 12; i++) {
      const a = ((i % 12) / 12) * Math.PI * 2;
      p.push(V(rx * Math.sin(a), y, rz * Math.cos(a) + 6));
    }
    return p;
  };
  const o0 = oval(90, 112, 0), o1 = oval(90, 112, 24), o2 = oval(82, 103, 34);
  for (let i = 0; i < 12; i++) {
    const h = o1[i].clone().add(o1[i + 1]).setY(0);
    const u0 = i / 12, u1 = (i + 1) / 12;
    goose.quad([o0[i], o0[i + 1], o1[i + 1], o1[i]],
      [at(R.baseSide, u0, 1), at(R.baseSide, u1, 1), at(R.baseSide, u1, 0.3), at(R.baseSide, u0, 0.3)], [[0, 0], [0, 0], [0, 0], [0, 0]], "base", 13, h);
    goose.quad([o1[i], o1[i + 1], o2[i + 1], o2[i]],
      [at(R.baseSide, u0, 0.3), at(R.baseSide, u1, 0.3), at(R.baseSide, u1, 0), at(R.baseSide, u0, 0)], [[0, 0], [0, 0], [0, 0], [0, 0]], "base", 13, h.clone().setY(100));
  }
  for (let j = 1; j < 11; j++) {
    const ids = [0, j, j + 1];
    const uv = (p, r) => at(r, 0.5 + p.x / 184, 0.5 + (p.z - 6) / 228);
    goose.tri(ids.map((i) => o2[i]), ids.map((i) => uv(o2[i], R.baseTop)), [[0, 0], [0, 0], [0, 0]], "base", 14, V(0, 1, 0));
    goose.tri(ids.map((i) => o0[i]), ids.map((i) => uv(o0[i], R.baseBottom)), [[0, 0], [0, 0], [0, 0]], "base", 15, V(0, -1, 0));
  }

  // webbed feet and legs
  const FOOT = [[-11, -30, 47], [11, -30, 47], [36, 36, 40], [13, 31, 41], [3, 66, 40], [-12, 31, 41], [-27, 42, 40]];
  for (const s of [-1, 1]) {
    const x0 = s * 40, z0 = -2, turn = s * 0.17;
    const place = (lx, lz, y) => {
      const x = lx * s, z = lz;
      return V(x0 + x * Math.cos(turn) + z * Math.sin(turn), y, z0 - x * Math.sin(turn) + z * Math.cos(turn));
    };
    const top = FOOT.map(([x, z, y]) => place(x, z, y));
    const bot = FOOT.map(([x, z]) => place(x, z, 34));
    const fuv = (lx, lz) => at(R.foot, 0.5 + lx / 76, (lz + 32) / 100);
    const fst = (i) => [FOOT[i][0], FOOT[i][1]];
    for (const ids of [[0, 1, 3], [1, 2, 3], [0, 3, 5], [3, 4, 5], [0, 5, 6]])
      goose.tri(ids.map((i) => top[i]), ids.map((i) => fuv(FOOT[i][0], FOOT[i][1])), ids.map(fst), "foot", s < 0 ? 16 : 17, V(0, 1, 0));
    const centre = place(0, 14, 38);
    for (let i = 0; i < 7; i++) {
      const j = (i + 1) % 7;
      const mid = top[i].clone().add(top[j]).multiplyScalar(0.5);
      const d = top[j].clone().sub(top[i]);
      let h = V(d.z, 0, -d.x).normalize();
      if (h.dot(mid.clone().sub(centre)) < 0) h.negate();
      const k = (v) => [v[0] * 0.96, v[1] * 0.96];
      goose.quad([bot[i], bot[j], top[j], top[i]],
        [fuv(...k(FOOT[i])), fuv(...k(FOOT[j])), fuv(FOOT[j][0], FOOT[j][1]), fuv(FOOT[i][0], FOOT[i][1])],
        [fst(i), fst(j), fst(j), fst(i)], "foot", s < 0 ? 18 : 19, h);
    }
    const leg = (cx, cz, y, r) => {
      const p = [];
      for (let i = 0; i <= 5; i++) {
        const a = ((i % 5) / 5) * Math.PI * 2 + 0.3;
        p.push(V(cx + r * Math.sin(a), y, cz + r * Math.cos(a)));
      }
      return p;
    };
    const a = leg(s * 41, -12, 42, 17), b = leg(s * 45, -16, 168, 30);
    for (let i = 0; i < 5; i++) {
      const h = a[i].clone().add(a[i + 1]).multiplyScalar(0.5).sub(V(s * 41, 42, -12));
      goose.quad([a[i], a[i + 1], b[i + 1], b[i]],
        [at(R.leg, i / 5, 1), at(R.leg, (i + 1) / 5, 1), at(R.leg, (i + 1) / 5, 0), at(R.leg, i / 5, 0)],
        [[0, 0], [0, 0], [0, 0], [0, 0]], "leg", s < 0 ? 20 : 21, h);
    }
  }

  smooth(goose); smooth(bonnet);
  return { goose, bonnet, outlineO: O };
}

// ---------- paint ----------
const hash = (x, y, z) => {
  let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(z | 0, 1442695041);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
};
function noise(x, y, z) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  const f = (t) => t * t * (3 - 2 * t);
  const u = f(x - xi), v = f(y - yi), w = f(z - zi);
  const l = (a, b, t) => a + (b - a) * t;
  const c = (i, j, k) => hash(xi + i, yi + j, zi + k);
  return l(l(l(c(0, 0, 0), c(1, 0, 0), u), l(c(0, 1, 0), c(1, 1, 0), u), v),
    l(l(c(0, 0, 1), c(1, 0, 1), u), l(c(0, 1, 1), c(1, 1, 1), u), v), w);
}
const fbm = (p, s) => noise(p.x / s, p.y / s, p.z / s) * 0.55 + noise(p.x / s * 2.3 + 7, p.y / s * 2.3, p.z / s * 2.3) * 0.3 +
  noise(p.x / s * 5.1, p.y / s * 5.1 + 3, p.z / s * 5.1) * 0.15;
const hex = (h) => [(h >> 16) & 255, (h >> 8) & 255, h & 255];
const C = {
  bone: hex(0x918b7c), concrete: hex(0x6e6a61), ochre: hex(0x75664a), brick: hex(0x6c3631), linen: hex(0x8b7f6d),
  film: hex(0x48443a), dark: hex(0x34302a), stone: hex(0x857764), baseC: hex(0x757168), eye: hex(0x231f1c),
};
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
const clamp = (t) => Math.max(0, Math.min(1, t));
const ss = (a, b, t) => { const x = clamp((t - a) / (b - a)); return x * x * (3 - 2 * x); };
function segD(z, y, a, b) {
  const dz = b[0] - a[0], dy = b[1] - a[1];
  const t = clamp(((z - a[0]) * dz + (y - a[1]) * dy) / (dz * dz + dy * dy));
  return { d: Math.hypot(z - a[0] - dz * t, y - a[1] - dy * t), t, side: Math.sign(dz * (y - a[1]) - dy * (z - a[0])) };
}
function poly(z, y, pts) {
  let best = { d: 1e9 };
  for (let i = 0; i < pts.length - 1; i++) {
    const r = segD(z, y, pts[i], pts[i + 1]);
    if (r.d < best.d) best = { d: r.d, t: (i + r.t) / (pts.length - 1), side: r.side };
  }
  return best;
}
// a shallow groove: a soft dark line with a paler lip above it
function groove(col, z, y, pts, w = 2.4, k = 0.24) {
  const r = poly(z, y, pts);
  if (r.d > w * 3) return col;
  const fade = ss(0, 0.18, r.t) * ss(1, 0.75, r.t);
  col = mix(col, C.dark, k * fade * ss(w, 0, r.d));
  if (r.side < 0) return col;
  return mul(col, 1 + 0.09 * fade * ss(w * 2.8, w * 0.8, r.d) * ss(0, w, r.d));
}
// each line is a curve: start, bend, end in (z, y)
const FEATHERS = [
  [[10, 290], [-90, 312], [-196, 318]],
  [[20, 262], [-60, 268], [-162, 298]],
  [[22, 236], [-40, 236], [-120, 272]],
  [[82, 306], [44, 272], [20, 312]],
  [[62, 268], [30, 232], [4, 276]],
  [[30, 320], [-2, 290], [-22, 328]],
].map(([a, b, c]) => Array.from({ length: 9 }, (_, i) => {
  const t = i / 8;
  return [0, 1].map((k) => (1 - t) ** 2 * a[k] + 2 * t * (1 - t) * b[k] + t * t * c[k]);
}));

function shade(kind, p, n, st, O) {
  let col;
  const slow = (fbm(p, 85) - 0.5) * 0.17;
  const paint = () => mix(mul(C.bone, 1 + slow), [128, 118, 96], 0.2 * ss(0.45, 0.8, fbm(V(p.x + 90, p.y, p.z), 130)));
  if (kind === "body" || kind === "wing") {
    col = paint();
    // paint worn softly through on the breast and the tail: one area each, fading into the paint
    const drift = (fbm(p, 55) - 0.5) * 0.55 + (noise(p.x / 9, p.y / 9, p.z / 9) - 0.5) * 0.12;
    const breast = Math.hypot(p.x * 0.85, (p.y - 228) * 0.95, p.z - 188) / 98;
    const tail = Math.hypot(p.x * 0.8, p.y - 330, p.z + 250) / 104;
    const wear = Math.max(ss(1.18, 0.8, breast + drift), ss(1.18, 0.8, tail + drift));
    const bare = mul(mix(C.concrete, C.film, 0.22), 1 + slow * 0.25 + (noise(p.x / 2.6, p.y / 2.6, p.z / 2.6) - 0.5) * 0.14);
    col = mix(col, bare, wear * 0.94);
    // dark film under the belly
    const under = ss(0.2, 0.95, -n.y + (fbm(p, 60) - 0.5) * 0.3) * ss(235, 160, p.y);
    col = mix(col, C.film, under * 0.72);
  }
  if (kind === "wing") {
    const [z, y] = st;
    for (const f of FEATHERS) col = groove(col, z, y, f, 2.8, 0.3);
    // the fold along the lower edge holds a little grime
    const r = poly(z, y, [O[5], O[6], O[7], O[8], O[9], O[0]]);
    col = mix(col, C.dark, 0.3 * ss(11, 0, r.d));
    col = mul(col, 1 + 0.09 * ss(28, 13, r.d) * ss(5, 14, r.d));
    const top = poly(z, y, [O[0], O[1], O[2], O[3], O[4], O[5]]);
    col = mix(col, C.dark, 0.18 * ss(7, 0, top.d));
  } else if (kind === "body") {
    const k = st[0];
    // the shadow tucked under each folded wing
    if (k < 7 && Math.abs(p.x) > 20) {
      const r = poly(p.z, p.y, [O[5], O[6], O[7], O[8], O[9], O[0]]);
      col = mix(col, C.dark, 0.52 * ss(28, 0, r.d));
      const top = poly(p.z, p.y, [O[0], O[1], O[2], O[3], O[4], O[5]]);
      col = mix(col, C.dark, 0.2 * ss(11, 0, top.d));
    }
    // three feathers in the tail
    if (p.z < -165 && n.y > -0.2) {
      for (const x of [-22, 0, 22]) col = mix(col, C.dark, 0.2 * ss(2.6, 0, Math.abs(p.x - x * (1 + (p.z + 200) / 160))) * ss(-170, -195, p.z));
    }
    // hairline across the neck: from the throat round the near side, thinning away
    if (k > 7.5 && k < 11) {
      const th = st[1]; // 180 is the throat, 270 the near or far side
      // degrees round from the throat toward the near (-x) side
      const round = ((th - 180) % 360 + 360) % 360;
      const g = p.x < 0 ? (round <= 180 ? round : 360 - round) : -Math.min(round, 360 - round);
      if (g > -12 && g < 125) {
        const t = clamp((g + 12) / 137);
        const cy = 425 + t * 24 + (noise(g / 31, 3, 1) - 0.5) * 8 + (noise(g / 9, 9, 2) - 0.5) * 2;
        const w = 2.2 * Math.pow(1 - t, 0.7);
        const d = p.y - cy;
        col = mix(col, C.dark, 0.85 * ss(w + 0.7, w * 0.2, Math.abs(d)) * ss(1, 0.7, t));
        col = mul(col, 1 + 0.07 * ss(4.5, 1, Math.abs(d + 3.5)) * (1 - t));
      }
    }
  } else if (kind === "bill") {
    col = mul(C.ochre, 1 + slow);
    const th = ((st[1] - 180) % 360 + 360) % 360; // 0 is underneath
    const side = Math.min(th, 360 - th);
    // the line of the mouth and a nostril on each side
    const mouth = p.y - (564.5 - (p.z - 190) * 0.06 + Math.sin((p.z - 185) / 14) * 1.3);
    col = mix(col, C.dark, 0.55 * ss(2.1, 0.3, Math.abs(mouth)) * ss(40, 70, side));
    if (mouth < 0) col = mul(col, 0.9);
    const nos = Math.hypot((p.z - 208) / 7, (p.y - (574 - (p.z - 208) * 0.25)) / 2.4);
    col = mix(col, C.dark, 0.75 * ss(1.2, 0.6, nos) * ss(100, 120, side));
  } else if (kind === "break") {
    col = mix(mul(C.stone, 1 + slow), C.concrete, noise(p.x / 4, p.y / 4, p.z / 4) * 0.7);
    const st2 = noise(p.x / 3.2 + 11, p.y / 3.2, p.z / 3.2);
    col = mix(col, [70, 62, 52], ss(0.68, 0.8, st2));
    col = mix(col, [158, 146, 125], ss(0.3, 0.18, st2));
  } else if (kind === "foot" || kind === "leg") {
    col = mul(C.ochre, 1 + slow);
    if (kind === "foot") {
      const [x, z] = st;
      for (const tip of [[36, 36], [3, 66], [-27, 42]]) {
        const r = segD(x, z, [0, -12], tip);
        col = mix(col, C.dark, 0.3 * ss(2.8, 0.4, r.d) * ss(0.15, 0.45, r.t));
        col = mul(col, 1 + 0.08 * ss(5, 2, Math.abs(r.d - 4.5)) * ss(0.2, 0.5, r.t));
      }
    } else col = mul(col, 0.94);
  } else if (kind === "base") {
    col = mul(C.baseC, 1 + slow * 0.7 + (noise(p.x / 2.4, p.y / 2.4, p.z / 2.4) - 0.5) * 0.17);
  } else if (kind === "eye") {
    const r = Math.hypot(st[0], st[1]);
    col = mix(C.eye, paint(), ss(0.3, 0.37, r));
    col = mix(col, C.dark, 0.55 * ss(0.09, 0.02, Math.abs(r - 0.4)));
  } else {
    // bonnet: faded woven check
    const [s, t] = st;
    const per = 25;
    const band = (v) => ss(-0.22, 0.22, Math.sin(((v + (noise(p.x / 20, p.y / 20, p.z / 20) - 0.5) * 3) / per) * Math.PI * 2));
    const a = band(s + 6), b = band(t + 3);
    col = mix(C.linen, C.brick, (a + b) * 0.47);
    const weave = (noise(s / 1.6, t / 5, 4) + noise(s / 5, t / 1.6, 8) - 1) * 0.16;
    col = mul(col, 1 + weave + slow * 1.4);
    col = mix(col, [125, 113, 98], 0.34 * ss(0.4, 0.75, fbm(p, 34))); // sun fade
    if (kind === "hem") col = mul(col, 0.8);
    if (kind === "brim") col = mul(col, 1 - 0.16 * ss(5, 1, Math.abs(t - 88)) + 0.05);
    if (kind === "tie" || kind === "end") col = mul(col, 1 - 0.2 * ss(3, 0, Math.min(s, 14 - s)));
    if (kind === "knot") col = mul(col, 0.9);
  }
  return col;
}

function paintTexture(tris, O) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = TEX;
  const ctx = canvas.getContext("2d");
  const img = ctx.createImageData(TEX, TEX);
  const d = img.data;
  const done = new Uint8Array(TEX * TEX);
  const p = V(0, 0, 0), n = V(0, 0, 0);
  const put = (x, y, t, a, b, c) => {
    p.set(0, 0, 0).addScaledVector(t.p[0], a).addScaledVector(t.p[1], b).addScaledVector(t.p[2], c);
    n.set(0, 0, 0).addScaledVector(t.n[0], a).addScaledVector(t.n[1], b).addScaledVector(t.n[2], c).normalize();
    const st = [t.st[0][0] * a + t.st[1][0] * b + t.st[2][0] * c, t.st[0][1] * a + t.st[1][1] * b + t.st[2][1] * c];
    let col = shade(t.kind, p, n, st, O);
    const grain = 1 + (noise(x / 1.7, y / 1.7, 5) - 0.5) * 0.11 + (hash(x, y, 3) - 0.5) * 0.035;
    col = mul(col, grain);
    const i = (y * TEX + x) * 4;
    d[i] = col[0]; d[i + 1] = col[1]; d[i + 2] = col[2]; d[i + 3] = 255;
  };
  // inside the triangles first, then a margin round them
  for (const pass of [0, 1.8]) {
    for (const t of tris) {
      const [[x0, y0], [x1, y1], [x2, y2]] = t.uv;
      const den = (y1 - y2) * (x0 - x2) + (x2 - x1) * (y0 - y2);
      if (Math.abs(den) < 1e-6) continue;
      for (let y = Math.max(0, Math.floor(Math.min(y0, y1, y2) - pass)); y <= Math.min(TEX - 1, Math.ceil(Math.max(y0, y1, y2) + pass)); y++)
        for (let x = Math.max(0, Math.floor(Math.min(x0, x1, x2) - pass)); x <= Math.min(TEX - 1, Math.ceil(Math.max(x0, x1, x2) + pass)); x++) {
          if (done[y * TEX + x]) continue;
          let a = ((y1 - y2) * (x + 0.5 - x2) + (x2 - x1) * (y + 0.5 - y2)) / den;
          let b = ((y2 - y0) * (x + 0.5 - x2) + (x0 - x2) * (y + 0.5 - y2)) / den;
          let c = 1 - a - b;
          const m = Math.min(a, b, c);
          if (m < -1e-4) {
            if (!pass) continue;
            const e = pass / Math.max(8, Math.hypot(x1 - x0, y1 - y0));
            if (m < -e * 3) continue;
            a = Math.max(0, a); b = Math.max(0, b); c = Math.max(0, c);
            const s = a + b + c; a /= s; b /= s; c /= s;
          }
          put(x, y, t, a, b, c);
          done[y * TEX + x] = 1;
        }
    }
  }
  // spread into whatever is left bare
  for (let pass = 0; pass < 4; pass++) {
    const add = [];
    for (let y = 0; y < TEX; y++)
      for (let x = 0; x < TEX; x++) {
        if (done[y * TEX + x]) continue;
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const X = x + dx, Y = y + dy;
          if (X >= 0 && Y >= 0 && X < TEX && Y < TEX && done[Y * TEX + X]) { add.push([y * TEX + x, Y * TEX + X]); break; }
        }
      }
    for (const [to, from] of add) { d.copyWithin(to * 4, from * 4, from * 4 + 4); done[to] = 1; }
  }
  for (let i = 0; i < TEX * TEX; i++) if (!done[i]) { d[i * 4] = C.bone[0]; d[i * 4 + 1] = C.bone[1]; d[i * 4 + 2] = C.bone[2]; d[i * 4 + 3] = 255; }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

function toGeometry(store) {
  const pos = [], nor = [], uv = [];
  for (const t of store.t)
    for (let i = 0; i < 3; i++) {
      pos.push(t.p[i].x, t.p[i].y, t.p[i].z);
      nor.push(t.n[i].x, t.n[i].y, t.n[i].z);
      uv.push(t.uv[i][0] / TEX, 1 - t.uv[i][1] / TEX);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  return g;
}

export default function make() {
  const { goose, bonnet, outlineO } = build();
  const map = paintTexture([...goose.t, ...bonnet.t], outlineO);
  const stone = new THREE.MeshStandardMaterial({ map, roughness: 0.88, metalness: 0 });
  const cloth = new THREE.MeshStandardMaterial({ map, roughness: 0.96, metalness: 0, side: THREE.DoubleSide });

  const parts = [["goose", goose, stone], ["bonnet", bonnet, cloth]].map(([name, s, m]) => {
    const mesh = new THREE.Mesh(toGeometry(s), m);
    mesh.name = name;
    mesh.castShadow = mesh.receiveShadow = true;
    return mesh;
  });

  // three quarters on, head to the right and a little nearer
  const turn = THREE.MathUtils.degToRad(70);
  const box = new THREE.Box3();
  for (const m of parts) {
    m.geometry.rotateY(turn);
    m.geometry.scale(0.001, 0.001, 0.001);
    m.geometry.computeBoundingBox();
    box.union(m.geometry.boundingBox);
  }
  const c = box.getCenter(new THREE.Vector3());
  const group = new THREE.Group();
  group.name = "concrete goose";
  for (const m of parts) {
    m.geometry.translate(-c.x, -box.min.y, -c.z);
    group.add(m);
  }
  return group;
}
