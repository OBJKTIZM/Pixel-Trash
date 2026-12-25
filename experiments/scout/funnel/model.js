import * as THREE from "three";

// A plastic funnel lying on its rim and spout. Built upright (axis = local Y, spout tip at 0,
// rim at 0.19, built in millimetres), then laid over until rim and spout both touch the ground.

const MM = 0.001, RAD = Math.PI / 180, TEX = 512;

// profile rings: [radius, height] in mm, going round the wall: outside downwards, inside upwards
const P = {
  Li: [78, 189.5], B: [85.5, 186.5], U: [81, 181], C: [80, 160], S: [17, 92], K: [13.1, 39], E: [10.4, 0],
  Ei: [7.8, 0], Ki: [10.5, 39], Si: [14.4, 93.2], Ci: [77.4, 160.8],
};

// spout end: cut at an angle (long side down), then chewed. Positive bite = plastic gone.
const BITE = [0, 6, -0.5, 11, 4, 1, 9, 7.5, 0, 5, -0.5, 2];
const SQUASH = [1.0, 0.95, 1.06, 0.82, 0.93, 1.04, 0.9, 0.96, 1.05, 0.93, 1.02, 0.97];
const around = (list, th) => { // value at any angle, between the twelve entries
  const t = (((th % 360) + 360) % 360) / 30, i = Math.floor(t);
  return list[i % 12] + (list[(i + 1) % 12] - list[i % 12]) * (t - i);
};
const cutY = (th) => 8 - 8 * Math.cos(th * RAD) + around(BITE, th);
const BEND = 40 * RAD, BEND_TO = 104 * RAD;

// ---------- noise ----------
function hash(x, y, z) {
  let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 2147483647);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}
function noise(x, y, z) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  const f = (t) => t * t * (3 - 2 * t), L = (a, b, t) => a + (b - a) * t;
  const u = f(x - xi), v = f(y - yi), w = f(z - zi);
  const c = (i, j, k) => hash(xi + i, yi + j, zi + k);
  return L(L(L(c(0, 0, 0), c(1, 0, 0), u), L(c(0, 1, 0), c(1, 1, 0), u), v),
           L(L(c(0, 0, 1), c(1, 0, 1), u), L(c(0, 1, 1), c(1, 1, 1), u), v), w);
}
const fbm = (x, y, z) => noise(x, y, z) * 0.6 + noise(x * 2.3 + 7, y * 2.3, z * 2.3) * 0.28 + noise(x * 5.1, y * 5.1 + 3, z * 5.1) * 0.12;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };

// ---------- geometry ----------
function buildTris() {
  const tris = [];
  const vert = (id, p, th, ring) => ({ id, p, th, ring });
  const polar = (r, y, th) => new THREE.Vector3(r * Math.cos(th * RAD), y, r * Math.sin(th * RAD));

  const bendQ = (amount) => {
    const d = new THREE.Vector3(Math.cos(BEND_TO), 0, Math.sin(BEND_TO));
    const to = new THREE.Vector3(0, -Math.cos(amount), 0).addScaledVector(d, Math.sin(amount));
    return new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, -1, 0), to);
  };
  const pivot = new THREE.Vector3(0, P.K[1], 0);

  function ring(name, n, start) {
    const out = [];
    for (let j = 0; j < n; j++) {
      const th = start + (j * 360) / n;
      let [r, y] = P[name];
      if (name === "E" || name === "Ei") {
        r *= around(SQUASH, th);
        y = cutY(th);
      }
      const p = polar(r, y, th);
      if (name === "K" || name === "Ki") p.sub(pivot).applyQuaternion(bendQ(BEND / 2)).add(pivot);
      if (name === "E" || name === "Ei") p.sub(pivot).applyQuaternion(bendQ(BEND)).add(pivot);
      out.push(vert(name + j, p, th, name));
    }
    return out;
  }

  const R = {
    Li: ring("Li", 20, 9), B: ring("B", 20, 9), U: ring("U", 20, 9), C: ring("C", 20, 9),
    S: ring("S", 12, 0), K: ring("K", 12, 0), E: ring("E", 12, 0),
    Ei: ring("Ei", 5, 0), Ki: ring("Ki", 5, 0), Si: ring("Si", 5, 0), Ci: ring("Ci", 20, 9),
  };

  const tri = (a, b, c, group, island) => tris.push({ v: [a, b, c], group, island });
  const turn = (v, add) => ({ ...v, th: v.th + add });
  // join two rings (any column counts) by walking round both
  function band(A, B, group, island, skip = []) {
    const n = A.length, m = B.length;
    const a = (i) => turn(A[i % n], i >= n ? 360 : 0), b = (j) => turn(B[j % m], j >= m ? 360 : 0);
    let i = 0, j = 0;
    if (n === m) {
      for (let k = 0; k < n; k++) {
        if (skip.includes(k)) continue;
        tri(a(k), a(k + 1), b(k), group, island);
        tri(a(k + 1), b(k + 1), b(k), group, island);
      }
      return;
    }
    while (i < n || j < m) {
      if (j >= m || (i < n && a(i + 1).th <= b(j + 1).th)) { tri(a(i), a(i + 1), b(j), group, island); i++; }
      else { tri(a(i), b(j + 1), b(j), group, island); j++; }
    }
  }

  // the broken triangle at the rim: apex at collar column k, upper front
  const k = 6, f = 0.28, g = 0.74;
  const mix = (ra, i, j, t, id, ringName) => vert(id, ra[i].p.clone().lerp(ra[j].p, t), ra[i].th + (ra[j].th - ra[i].th) * t, ringName);
  // points on the two break lines, rim top down to the apex, at each profile ring
  const down = (from, y) => from + (1 - from) * (189.5 - y) / 29.5;
  const L1 = mix(R.Li, k - 1, k, f, "L1", "Li"), B1 = mix(R.B, k - 1, k, down(f, 186.5), "B1", "B"), U1 = mix(R.U, k - 1, k, down(f, 181), "U1", "U");
  const up = (to, y) => to * (1 - (189.5 - y) / 29.5);
  const L2 = mix(R.Li, k, k + 1, g, "L2", "Li"), B2 = mix(R.B, k, k + 1, up(g, 186.5), "B2", "B"), U2 = mix(R.U, k, k + 1, up(g, 181), "U2", "U");
  const skip = [k - 1, k];

  band(R.Li, R.B, "rim", "rim", skip);
  band(R.B, R.U, "rim", "rim", skip);
  band(R.U, R.C, "collar", "rim", skip);
  band(R.C, R.S, "cone", "cone");
  band(R.S, R.K, "spout", "spout");
  band(R.K, R.E, "spout", "spout");
  band(R.E, R.Ei, "end", "spout");
  band(R.Ei, R.Ki, "ispout", "ispout");
  band(R.Ki, R.Si, "ispout", "ispout");
  band(R.Si, R.Ci, "icone", "icone");
  band(R.Ci, R.Li, "rim", "irim", skip);

  const { Li, B, U, C, Ci } = R;
  // left of the break
  tri(Li[k - 1], L1, B[k - 1], "rim", "rim"); tri(L1, B1, B[k - 1], "rim", "rim");
  tri(B[k - 1], B1, U1, "rim", "rim"); tri(B[k - 1], U1, U[k - 1], "rim", "rim");
  tri(U[k - 1], U1, C[k], "collar", "rim"); tri(U[k - 1], C[k], C[k - 1], "collar", "rim");
  tri(Ci[k - 1], Ci[k], Li[k - 1], "rim", "irim"); tri(Ci[k], L1, Li[k - 1], "rim", "irim");
  // right of the break
  tri(L2, Li[k + 1], B2, "rim", "rim"); tri(Li[k + 1], B[k + 1], B2, "rim", "rim");
  tri(B2, B[k + 1], U[k + 1], "rim", "rim"); tri(B2, U[k + 1], U2, "rim", "rim");
  tri(U2, U[k + 1], C[k], "collar", "rim"); tri(C[k], U[k + 1], C[k + 1], "collar", "rim");
  tri(Ci[k], Ci[k + 1], L2, "rim", "irim"); tri(Ci[k + 1], Li[k + 1], L2, "rim", "irim");
  // broken wall, facing into the gap
  const gap = C[k].p.clone().add(L1.p).add(L2.p).divideScalar(3);
  for (const [L, Bm, Um] of [[L1, B1, U1], [L2, B2, U2]]) {
    for (const t of [[L, Bm, Um], [L, Um, C[k]], [L, C[k], Ci[k]]]) {
      const n = new THREE.Triangle(t[0].p, t[1].p, t[2].p).getNormal(new THREE.Vector3());
      const to = gap.clone().sub(t[0].p);
      if (n.dot(to) < 0) [t[1], t[2]] = [t[2], t[1]];
      tri(t[0], t[1], t[2], "brk" + L.id, "brk");
    }
  }

  // hanging tab: one thin sheet with a real hole, on the rim, top and a little back
  const a1 = mix(B, 10, 11, 0.02, "t0", "B"), a2 = mix(B, 10, 11, 0.98, "t1", "B");
  const mid = a1.p.clone().add(a2.p).multiplyScalar(0.5);
  const side = a2.p.clone().sub(a1.p).normalize();
  const out = new THREE.Vector3(mid.x, 0, mid.z).normalize();
  const at = (s, o, id) => vert(id, mid.clone().addScaledVector(side, s).addScaledVector(out, o).setY(mid.y - o * 0.04), 0);
  const outer = [a1, a2, at(10, 27, "t2"), at(-10, 27, "t3")];
  const hole = [at(-6.5, 8, "h0"), at(6.5, 8, "h1"), at(4.5, 19, "h2"), at(-4.5, 19, "h3")];
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4;
    tri(outer[i], outer[j], hole[j], "tab", "tab");
    tri(outer[i], hole[j], hole[i], "tab", "tab");
  }
  const tabFrame = { mid, side, out };
  return { tris, tabFrame };
}

// ---------- uv layout (pixels) ----------
function layoutUV(tris, tabFrame) {
  const SIN = 0.681;
  const prof = (t, y, r) => { // distance down the profile, mm
    if (t === "rim") return y >= 186.5 ? Math.hypot(r - 78, y - 189.5) : y >= 181 ? 8 + (186.5 - y) * 1.3 : 15.5 + (181 - y);
    return 0;
  };
  for (const t of tris) {
    const thc = (t.v[0].th + t.v[1].th + t.v[2].th) / 3;
    const near = (th, mid) => th - 360 * Math.round((th - mid) / 360);
    t.uv = t.v.map((v, i) => {
      const { p } = v, r = Math.hypot(p.x, p.z);
      if (t.island === "cone" || t.island === "icone") {
        const h = Math.floor((((thc % 360) + 360) % 360) / 180);
        const mid = 90 + 180 * h;
        const phi = (near(v.th, mid) - mid) * SIN * RAD, s = r / SIN;
        const cx = 128 + 256 * h, cy = t.island === "cone" ? 140 : 272;
        return [cx + s * Math.sin(phi) * 1.1, cy - s * Math.cos(phi) * 1.1];
      }
      if (t.island === "rim" || t.island === "irim") {
        const h = Math.floor(((((thc - 9) % 360) + 360) % 360) / 180);
        const mid = 99 + 180 * h;
        const u = 166 + (near(v.th, mid) - mid) * RAD * 82 * 1.18;
        const d = t.island === "rim" ? prof("rim", p.y, r) : 189.5 - p.y;
        const v0 = t.island === "rim" ? 281 + 50 * h : 382 + 42 * h;
        return [u, v0 + d * 1.18];
      }
      if (t.island === "spout" || t.island === "ispout") {
        const th = near(v.th, near(thc, 180));
        const name = v.ring;
        const rr = P[name][0];
        const u = 402 + (th - 180) * RAD * rr * 1.15;
        let d = 93.2 - P[name][1];
        if (name === "E") d = 92 - cutY(th);
        if (name === "Ei") d = t.island === "spout" ? 92 - cutY(th) + 6 : 93 - cutY(th);
        if (t.island === "spout") return [u, 281 + d * 1.18];
        return [u, 408 + d * 1.02];
      }
      if (t.island === "tab") {
        const q = p.clone().sub(tabFrame.mid);
        return [46 + q.dot(tabFrame.side) * 1.3, 468 + q.dot(tabFrame.out) * 1.25];
      }
      // broken wall
      return [110 + [0, 24, 12][i], 472 + [0, 6, 28][i]];
    });
  }
}

// ---------- paint ----------
const BASE = [125, 112, 77];      // dull greyish ochre, #7d704d
const FADED = [124, 115, 86];
const OIL = [42, 35, 28];         // dull grey-brown
const DUST = [126, 121, 108];

function crackPoints() {
  const th0 = 9 + 18 * 6;
  return [[th0, 160.5], [th0 + 2.5, 149], [th0 + 3, 139], [th0 + 6, 128], [th0 + 7, 119], [th0 + 9.5, 110]];
}
function crackDist(th, y, r) {
  const pts = crackPoints();
  let best = 1e9, along = 0;
  for (let i = 0; i < pts.length - 1; i++) {
    const ax = (pts[i][0] - th) * RAD * r, ay = (pts[i][1] - y) * 1.3;
    const bx = (pts[i + 1][0] - th) * RAD * r, by = (pts[i + 1][1] - y) * 1.3;
    const dx = bx - ax, dy = by - ay;
    const t = clamp(-(ax * dx + ay * dy) / (dx * dx + dy * dy));
    const d = Math.hypot(ax + dx * t, ay + dy * t);
    if (d < best) { best = d; along = (i + t) / (pts.length - 1); }
  }
  return [best, along];
}

function colour(group, p, up, px, py) {
  const r = Math.hypot(p.x, p.z), y = p.y;
  const th = ((Math.atan2(p.z, p.x) / RAD) + 360) % 360;
  const inside = group === "ispout" || group === "icone" || group === "irim";
  const c = BASE.slice();
  const over = (col, a) => { for (let i = 0; i < 3; i++) c[i] += (col[i] - c[i]) * clamp(a); };
  const shade = (k) => { for (let i = 0; i < 3; i++) c[i] *= k; };

  // sun fade on the side that lay upward, slow unevenness, fine grain
  over(FADED, smooth(0.35, 0.75, fbm(p.x / 46 + 9, p.y / 46, p.z / 46) - 0.18 * Math.cos(th * RAD)));
  shade(1 + (fbm(p.x / 24, p.y / 24, p.z / 24) - 0.5) * 0.2);
  const grain = noise(px / 1.7, py / 1.7, 5) - 0.5 + (hash(px, py, 11) - 0.5) * 0.4;
  shade(1 + grain * 0.075);

  if (group.startsWith("brk")) { shade(1.1); return c; } // the 2 to 3 mm wall, barely paler

  // moulded folds: soft dark and light edges
  if (!inside && group !== "tab") {
    if (y > 174 && y < 181.5) shade(1 - 0.14 * smooth(174, 181, y));
    if (y > 184) shade(1.05);
    shade(1 - 0.13 * Math.exp(-(((y - 159) / 2.4) ** 2)));
    shade(1 - 0.15 * Math.exp(-(((y - 89.5) / 2.6) ** 2)));
    shade(1 + 0.07 * Math.exp(-(((y - 95) / 2.2) ** 2)));
  }

  // oil: one smooth film, darkest in the throat, fading out toward the rim
  const n = fbm(p.x / 40 + 3, p.y / 40, p.z / 40);
  if (inside) {
    const low = Math.cos((th + 30) * RAD); // 1 toward the floor and back of the inside
    const top = 158 + 4 * low + (n - 0.5) * 8; // the upper wall and collar stay plain
    const oil = Math.pow(smooth(top, 115, y), 0.6);
    over(OIL, oil * 0.96);
    // dust stuck in it: a thin even haze, a little more where it could settle
    over(DUST, 0.14 * smooth(0, 0.6, oil) * (0.5 + 0.5 * smooth(-0.1, 0.8, up)));
  } else if (group !== "tab") {
    // the oil that came out of the spout
    over(OIL, 0.72 * smooth(60, 12, y + (n - 0.5) * 10));
  }

  // hairline from the gap's inner corner, thinning to nothing
  if (group === "cone" || group === "icone" || group === "collar") {
    const [d, along] = crackDist(th, y, r);
    const w = 0.65 * (1 - along) + 0.1;
    over([66, 54, 34], smooth(w + 0.55, w * 0.3, d) * (0.85 - 0.5 * along * along) * (inside ? 0.6 : 1));
  }
  return c;
}

function paint(tris) {
  const cv = document.createElement("canvas");
  cv.width = cv.height = TEX;
  const ctx = cv.getContext("2d");
  const img = ctx.createImageData(TEX, TEX);
  for (let i = 0; i < TEX * TEX; i++) img.data.set([...BASE, 255], i * 4);
  const done = new Uint8Array(TEX * TEX);
  const p = new THREE.Vector3();
  for (const pad of [0, 3]) {
    for (const t of tris) {
      const [a, b, c] = t.uv;
      const area = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]);
      if (Math.abs(area) < 1e-4) continue;
      const lens = [[b, c], [c, a], [a, b]].map(([u, v]) => Math.hypot(v[0] - u[0], v[1] - u[1]));
      const x0 = Math.max(0, Math.floor(Math.min(a[0], b[0], c[0]) - pad)), x1 = Math.min(TEX - 1, Math.ceil(Math.max(a[0], b[0], c[0]) + pad));
      const y0 = Math.max(0, Math.floor(Math.min(a[1], b[1], c[1]) - pad)), y1 = Math.min(TEX - 1, Math.ceil(Math.max(a[1], b[1], c[1]) + pad));
      const group = t.island === "irim" ? "irim" : t.group;
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
        const idx = y * TEX + x;
        if (done[idx]) continue;
        const qx = x + 0.5, qy = y + 0.5;
        const w0 = ((b[0] - qx) * (c[1] - qy) - (c[0] - qx) * (b[1] - qy)) / area;
        const w1 = ((c[0] - qx) * (a[1] - qy) - (a[0] - qx) * (c[1] - qy)) / area;
        const w = [w0, w1, 1 - w0 - w1];
        const out = Math.max(...w.map((v, i) => (-v * Math.abs(area)) / lens[i]));
        if (out > pad) continue;
        p.set(0, 0, 0);
        for (let i = 0; i < 3; i++) p.addScaledVector(t.v[i].p, w[i]);
        const col = colour(group, p, t.up, x, y);
        img.data.set([col[0], col[1], col[2], 255], idx * 4);
        done[idx] = 1;
      }
    }
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

// ---------- assemble ----------
export default function make() {
  const { tris, tabFrame } = buildTris();
  layoutUV(tris, tabFrame);

  // lay it over: find the tilt where rim and spout touch the ground together
  const height = (p, t) => -Math.cos(t) * p.x + Math.sin(t) * p.y;
  const all = tris.flatMap((t) => t.v.map((v) => v.p));
  const rim = all.filter((p) => p.y > 120), tip = all.filter((p) => p.y < 60);
  const low = (set, t) => Math.min(...set.map((p) => height(p, t)));
  let lo = 0, hi = 60 * RAD;
  for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; if (low(rim, m) < low(tip, m)) lo = m; else hi = m; }
  const tilt = lo;
  const lay = new THREE.Matrix4().makeBasis(
    new THREE.Vector3(Math.sin(tilt), -Math.cos(tilt), 0),
    new THREE.Vector3(Math.cos(tilt), Math.sin(tilt), 0),
    new THREE.Vector3(0, 0, 1));
  const M = new THREE.Matrix4().makeRotationY(17 * RAD).multiply(lay);

  const world = all.map((p) => p.clone().applyMatrix4(M));
  const box = new THREE.Box3().setFromPoints(world);
  const shift = new THREE.Vector3(-(box.min.x + box.max.x) / 2, -box.min.y, -(box.min.z + box.max.z) / 2);

  // normals: smooth within a group, hard between groups
  const sums = new Map();
  for (const t of tris) {
    const [a, b, c] = t.v.map((v) => v.p);
    const n = new THREE.Vector3().subVectors(b, a).cross(new THREE.Vector3().subVectors(c, a));
    t.up = n.clone().applyMatrix4(M).normalize().y;
    n.normalize();
    t.v.forEach((v, i) => {
      // weight by corner angle so the triangulation does not tilt the shading
      const o = t.v[(i + 1) % 3].p, q = t.v[(i + 2) % 3].p;
      const w = new THREE.Vector3().subVectors(o, v.p).angleTo(new THREE.Vector3().subVectors(q, v.p));
      const key = t.group + ":" + v.id;
      if (!sums.has(key)) sums.set(key, new THREE.Vector3());
      sums.get(key).addScaledVector(n, w);
    });
  }

  const seg = (a, b) => new THREE.Vector2(P[a][1] - P[b][1], P[b][0] - P[a][0]).normalize();
  const lip = seg("Li", "B"), under = seg("B", "U"), collar = seg("U", "C"), cone = seg("C", "S"), icone = seg("Si", "Ci"), icollar = seg("Ci", "Li");
  const round = {
    rim: { Li: lip.clone().add(icollar), B: lip.clone().add(under), U: under, Ci: icollar },
    collar: { U: collar, C: collar }, cone: { C: cone, S: cone }, icone: { Si: icone, Ci: icone },
  };
  const normalOf = (t, v) => {
    const q = round[t.group]?.[v.ring];
    if (!q) return sums.get(t.group + ":" + v.id).clone().normalize();
    return new THREE.Vector3(q.x * Math.cos(v.th * RAD), q.y, q.x * Math.sin(v.th * RAD)).normalize();
  };

  const tex = paint(tris);

  const pos = [], nor = [], uv = [];
  for (const t of tris) {
    t.v.forEach((v, i) => {
      const p = v.p.clone().applyMatrix4(M).add(shift).multiplyScalar(MM);
      // shift was measured in mm, before scaling
      pos.push(p.x, p.y, p.z);
      const n = normalOf(t, v).transformDirection(M);
      nor.push(n.x, n.y, n.z);
      uv.push(t.uv[i][0] / TEX, 1 - t.uv[i][1] / TEX);
    });
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));

  const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.66, metalness: 0, side: THREE.DoubleSide });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = "funnel";
  const group = new THREE.Group();
  group.name = "funnel";
  group.add(mesh);
  return group;
}
