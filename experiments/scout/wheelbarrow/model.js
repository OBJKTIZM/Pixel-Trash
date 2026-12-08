import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

// ---------------------------------------------------------------- helpers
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

const TEX = 1024;
const RECT = {
  outer: [0, 0, 512, 512], // tub, painted outside
  inner: [512, 0, 512, 512], // tub, inside (rusty bare steel)
  steel: [0, 512, 256, 256], // frame tubes, lip
  rubber: [256, 512, 256, 256], // tire
  wood: [512, 512, 256, 256], // grip
  rim: [768, 512, 256, 256], // wheel dish
  dirt: [0, 768, 256, 256], // soil mound
};
const PAD = 2;
function uvIn(rectName, a, b) {
  const [x0, y0, w, h] = RECT[rectName];
  return [(x0 + PAD + a * (w - 2 * PAD)) / TEX, 1 - (y0 + PAD + (1 - b) * (h - 2 * PAD)) / TEX];
}
function mapRect(geom, rectName) {
  const uv = geom.attributes.uv;
  for (let i = 0; i < uv.count; i++) {
    const [u, v] = uvIn(rectName, uv.getX(i), uv.getY(i));
    uv.setXY(i, u, v);
  }
  return geom;
}
function plain(geom) {
  // keep only position / normal / uv, non-indexed, so everything merges
  for (const k of Object.keys(geom.attributes)) if (!["position", "normal", "uv"].includes(k)) geom.deleteAttribute(k);
  return geom.index ? geom.toNonIndexed() : geom;
}

// ------------------------------------------------------------------ tubes
function tube(pts, radius, sides, o = {}) {
  const closed = !!o.closed;
  const n = pts.length;
  const at = (i) => pts[(i + n) % n];
  const m = closed ? n + 1 : n;
  const pos = [], nor = [], uv = [], idx = [];
  // cumulative length
  const cum = [0];
  for (let i = 1; i < m; i++) cum.push(cum[i - 1] + at(i).distanceTo(at(i - 1)));
  const total = cum[m - 1] || 1;
  let prevN = null;
  const rings = [];
  for (let i = 0; i < m; i++) {
    const p = at(i);
    let dIn = null, dOut = null;
    if (closed || i > 0) dIn = p.clone().sub(at(i - 1)).normalize();
    if (closed || i < m - 1) dOut = at(i + 1).clone().sub(p).normalize();
    if (closed && i === m - 1) { dIn = p.clone().sub(at(i - 1)).normalize(); dOut = at(i + 1).clone().sub(p).normalize(); }
    const t = new THREE.Vector3();
    if (dIn) t.add(dIn);
    if (dOut) t.add(dOut);
    t.normalize();
    let s = 1;
    if (dIn && dOut) s = 1 / Math.max(0.65, t.dot(dIn));
    let nn;
    if (o.ref) nn = new THREE.Vector3().crossVectors(o.ref, t).normalize();
    else if (!prevN) {
      const ref = Math.abs(t.y) > 0.9 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0);
      nn = new THREE.Vector3().crossVectors(ref, t).normalize();
    } else nn = prevN.clone().sub(t.clone().multiplyScalar(prevN.dot(t))).normalize();
    prevN = nn;
    const bb = new THREE.Vector3().crossVectors(t, nn);
    rings.push({ p, t, nn, bb, s, a: cum[i] / total });
  }
  const R = (i) => (Array.isArray(radius) ? radius[Math.min(i, radius.length - 1)] : radius);
  for (let i = 0; i < m; i++) {
    const { p, nn, bb, s, a } = rings[i];
    for (let j = 0; j <= sides; j++) {
      const ang = (j / sides) * Math.PI * 2;
      const d = nn.clone().multiplyScalar(Math.cos(ang)).add(bb.clone().multiplyScalar(Math.sin(ang)));
      const q = p.clone().add(d.clone().multiplyScalar(R(i % n) * s));
      pos.push(q.x, q.y, q.z);
      nor.push(d.x, d.y, d.z);
      uv.push(a, j / sides);
    }
  }
  const row = sides + 1;
  for (let i = 0; i < m - 1; i++)
    for (let j = 0; j < sides; j++) {
      const A = i * row + j, A1 = A + 1, B = (i + 1) * row + j, B1 = B + 1;
      idx.push(A, A1, B, A1, B1, B);
    }
  const g = new THREE.BufferGeometry();
  const cap = (ringI, dir) => {
    const { p, t, nn, bb, s } = rings[ringI];
    const c = pos.length / 3;
    pos.push(p.x, p.y, p.z);
    nor.push(t.x * dir, t.y * dir, t.z * dir);
    uv.push(0.5, 0.5);
    for (let j = 0; j < sides; j++) {
      const ang = (j / sides) * Math.PI * 2;
      const d = nn.clone().multiplyScalar(Math.cos(ang)).add(bb.clone().multiplyScalar(Math.sin(ang)));
      const q = p.clone().add(d.multiplyScalar(R(ringI % n) * s));
      pos.push(q.x, q.y, q.z);
      nor.push(t.x * dir, t.y * dir, t.z * dir);
      uv.push(0.5, 0.5);
    }
    for (let j = 0; j < sides; j++) {
      const a = c + 1 + j, b = c + 1 + ((j + 1) % sides);
      if (dir > 0) idx.push(c, a, b);
      else idx.push(c, b, a);
    }
  };
  if (!closed && o.caps !== false) { cap(0, -1); cap(m - 1, 1); }
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  return g;
}

// cut corners so tube bends look rounded
function chamfer(raw, cut) {
  const out = [raw[0]];
  for (let i = 1; i < raw.length - 1; i++) {
    const p = raw[i], a = raw[i - 1], b = raw[i + 1];
    const ca = Math.min(cut, p.distanceTo(a) * 0.45), cb = Math.min(cut, p.distanceTo(b) * 0.45);
    out.push(p.clone().add(a.clone().sub(p).normalize().multiplyScalar(ca)));
    out.push(p.clone().add(b.clone().sub(p).normalize().multiplyScalar(cb)));
  }
  out.push(raw[raw.length - 1]);
  return out;
}
const V = (x, y, z) => new THREE.Vector3(x, y, z);

// -------------------------------------------------------------------- tub
const HOLES = [
  { z: 0.2, x: 0.05, rz: 0.05, rx: 0.042 },
  { z: 0.385, x: -0.065, rz: 0.03, rx: 0.024 },
];

function buildTub() {
  const st = [
    { zt: -0.36, zb: -0.29, yt: 0.665, yb: 0.375, wt: 0.365, wb: 0.205 },
    { zt: -0.02, zb: -0.02, yt: 0.665, yb: 0.315, wt: 0.335, wb: 0.17 },
    { zt: 0.3, zb: 0.3, yt: 0.655, yb: 0.345, wt: 0.265, wb: 0.13 },
    { zt: 0.585, zb: 0.55, yt: 0.645, yb: 0.47, wt: 0.17, wb: 0.075 },
  ];
  const ringPts = (s) => {
    const mw = (s.wt + s.wb) / 2 + 0.022, my = (s.yt + s.yb) / 2 - 0.01, mz = (s.zt + s.zb) / 2;
    return [V(-s.wt, s.yt, s.zt), V(-mw, my, mz), V(-s.wb, s.yb, s.zb), V(s.wb, s.yb, s.zb), V(mw, my, mz), V(s.wt, s.yt, s.zt)];
  };
  const ctrl = st.map(ringPts);
  const NR = 7;
  const rings = [];
  for (let r = 0; r < NR; r++) rings.push([]);
  for (let k = 0; k < 6; k++) {
    const c = new THREE.CatmullRomCurve3(ctrl.map((r) => r[k]), false, "catmullrom", 0.5);
    for (let r = 0; r < NR; r++) rings[r].push(c.getPoint(r / (NR - 1)));
  }
  // damage: a crease on the right side, a sagging rim on the left front
  for (const ring of rings) {
    const z = ring[2].z;
    const d = 0.05 * Math.exp(-(((z - 0.06) / 0.14) ** 2));
    ring[4].x -= d; ring[3].x -= d * 0.3; ring[5].x -= d * 0.55; ring[4].y -= d * 0.15;
    const g = Math.exp(-(((z - 0.3) / 0.16) ** 2));
    ring[0].y -= 0.04 * g; ring[0].x += 0.022 * g; ring[1].x += 0.012 * g;
  }
  // inner skin
  const T = 0.011;
  const inner = rings.map((ring, r) =>
    ring.map((p, k) => {
      const q = p.clone();
      const sgn = k < 3 ? 1 : -1;
      q.x += sgn * (k === 1 || k === 4 ? T : k === 0 || k === 5 ? T * 1.3 : T);
      if (k === 2 || k === 3) q.y += T;
      if (k === 1 || k === 4) q.y += T * 0.5;
      if (r === 0) q.z += T;
      if (r === NR - 1) q.z -= T;
      return q;
    })
  );

  const buildHull = (rg, want, rectName) => {
    const pos = [], uv = [], tri = [];
    const c = new THREE.Vector3();
    let cnt = 0;
    for (const ring of rg) for (const p of ring) { c.add(p); cnt++; }
    c.divideScalar(cnt);
    for (const ring of rg) {
      const cumd = [0];
      for (let k = 1; k < 6; k++) cumd.push(cumd[k - 1] + ring[k].distanceTo(ring[k - 1]));
      const mid = (cumd[2] + cumd[3]) / 2;
      for (let k = 0; k < 6; k++) {
        const p = ring[k];
        pos.push(p.x, p.y, p.z);
        uv.push(...uvIn(rectName, (p.z + 0.4) / 1.0, (cumd[k] - mid + 0.6) / 1.2));
      }
    }
    const P = (i) => V(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]);
    const addTri = (i, j, k) => {
      const a = P(i), b = P(j), cc = P(k);
      const n = b.clone().sub(a).cross(cc.clone().sub(a));
      const fc = a.clone().add(b).add(cc).divideScalar(3).sub(c);
      if (n.dot(fc) * want < 0) tri.push(i, k, j);
      else tri.push(i, j, k);
    };
    for (let r = 0; r < rg.length - 1; r++)
      for (let k = 0; k < 5; k++) {
        const a = r * 6 + k, b = r * 6 + k + 1, d = (r + 1) * 6 + k, e = (r + 1) * 6 + k + 1;
        addTri(a, b, e); addTri(a, e, d);
      }
    // end caps (own vertices, crisp edge)
    for (const r of [0, rg.length - 1]) {
      const base = pos.length / 3;
      const cen = V(0, 0, 0);
      for (const p of rg[r]) cen.add(p);
      cen.divideScalar(6);
      pos.push(cen.x, cen.y, cen.z); uv.push(...uvIn(rectName, 0.5, 0.5));
      for (const p of rg[r]) { pos.push(p.x, p.y, p.z); uv.push(...uvIn(rectName, (p.x + 0.4) / 0.8, (p.y - 0.25) / 0.5)); }
      for (let k = 0; k < 5; k++) addTri(base, base + 1 + k, base + 2 + k);
      addTri(base, base + 6, base + 1);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(tri);
    g.computeVertexNormals();
    return g;
  };
  const outer = buildHull(rings, 1, "outer");
  const inn = buildHull(inner, -1, "inner");

  // flat lip joining outer and inner top edges
  const lp = [], lu = [], li = [];
  const quad = (a, b, c, d) => {
    const base = lp.length / 3;
    for (const p of [a, b, c, d]) { lp.push(p.x, p.y, p.z); lu.push(...uvIn("steel", 0.5 + p.x * 0.3, 0.5 + p.z * 0.3)); }
    const n = b.clone().sub(a).cross(c.clone().sub(a));
    if (n.y < 0) li.push(base, base + 2, base + 1, base, base + 3, base + 2);
    else li.push(base, base + 1, base + 2, base, base + 2, base + 3);
  };
  for (let r = 0; r < NR - 1; r++) {
    quad(rings[r][0], rings[r + 1][0], inner[r + 1][0], inner[r][0]);
    quad(rings[r][5], rings[r + 1][5], inner[r + 1][5], inner[r][5]);
  }
  quad(rings[0][0], rings[0][5], inner[0][5], inner[0][0]);
  quad(rings[NR - 1][0], rings[NR - 1][5], inner[NR - 1][5], inner[NR - 1][0]);
  const lip = new THREE.BufferGeometry();
  lip.setAttribute("position", new THREE.Float32BufferAttribute(lp, 3));
  lip.setAttribute("uv", new THREE.Float32BufferAttribute(lu, 2));
  lip.setIndex(li);
  lip.computeVertexNormals();

  // rolled rim bead around the top edge
  const loop = [];
  for (let r = 0; r < NR; r++) loop.push(rings[r][0].clone().lerp(inner[r][0], 0.5).add(V(0, 0.003, 0)));
  for (let r = NR - 1; r >= 0; r--) loop.push(rings[r][5].clone().lerp(inner[r][5], 0.5).add(V(0, 0.003, 0)));
  const bead = mapRect(tube(loop, 0.0105, 5, { closed: true, ref: V(0, 1, 0) }), "steel");

  const floorPts = inner.map((r) => [(r[2].z + r[3].z) / 2, r[2].y]);
  const floorAt = (z) => {
    for (let i = 0; i < floorPts.length - 1; i++) {
      const [z0, y0] = floorPts[i], [z1, y1] = floorPts[i + 1];
      if (z >= z0 && z <= z1) return y0 + ((y1 - y0) * (z - z0)) / (z1 - z0);
    }
    return floorPts[floorPts.length - 1][1];
  };
  return { geoms: [outer, inn, lip, bead], floorAt };
}

// ----------------------------------------------------------------- texture
function makeTexture() {
  const cv = typeof document !== "undefined" ? Object.assign(document.createElement("canvas"), { width: TEX, height: TEX }) : new OffscreenCanvas(TEX, TEX);
  const g = cv.getContext("2d");
  const R = rng(1187);
  g.fillStyle = "#303030";
  g.fillRect(0, 0, TEX, TEX);

  const blot = (x, y, r, col, a) => {
    const gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, `rgba(${col},${a})`);
    gr.addColorStop(1, `rgba(${col},0)`);
    g.fillStyle = gr;
    g.fillRect(x - r, y - r, 2 * r, 2 * r);
  };
  const withRect = (name, fn) => {
    const [x0, y0, w, h] = RECT[name];
    g.save();
    g.beginPath(); g.rect(x0, y0, w, h); g.clip();
    fn(x0, y0, w, h);
    g.restore();
  };
  const speckle = (x0, y0, w, h, n, cols, smax) => {
    for (let i = 0; i < n; i++) {
      g.fillStyle = cols[(R() * cols.length) | 0];
      const s = 1 + R() * smax;
      g.fillRect(x0 + R() * w, y0 + R() * h, s, s);
    }
  };
  const streaks = (x0, y0, w, h, n, col, vertical, a) => {
    for (let i = 0; i < n; i++) {
      const x = x0 + R() * w, y = y0 + R() * h, len = 30 + R() * 110, th = 1 + R() * 3.5;
      g.fillStyle = `rgba(${col},${a * (0.4 + R() * 0.6)})`;
      if (vertical) g.fillRect(x, y, th, len); else g.fillRect(x, y, len, th);
    }
  };
  const chips = (x0, y0, w, h, n, base, edge) => {
    for (let i = 0; i < n; i++) {
      const cx = x0 + R() * w, cy = y0 + R() * h, r = 3 + R() * 9;
      g.beginPath();
      const k = 5 + ((R() * 4) | 0);
      for (let j = 0; j < k; j++) {
        const a = (j / k) * Math.PI * 2, rr = r * (0.5 + R() * 0.7);
        g.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr * 0.8);
      }
      g.closePath();
      g.fillStyle = edge; g.fill();
      g.save(); g.translate(cx, cy); g.scale(0.65, 0.65); g.translate(-cx, -cy);
      g.fillStyle = base; g.fill(); g.restore();
    }
  };

  // --- tub outside: faded olive-green paint, rust at the floor and rim
  withRect("outer", (x0, y0, w, h) => {
    g.fillStyle = "#566f4b"; g.fillRect(x0, y0, w, h);
    for (let i = 0; i < 45; i++) blot(x0 + R() * w, y0 + R() * h, 30 + R() * 80, R() < 0.5 ? "150,168,128" : "36,52,34", 0.2);
    for (let i = 0; i < 40; i++) blot(x0 + R() * w, y0 + h * (0.33 + R() * 0.34), 18 + R() * 50, R() < 0.6 ? "132,68,30" : "98,48,22", 0.55);
    for (let i = 0; i < 45; i++) blot(x0 + R() * w, y0 + (R() < 0.5 ? R() * h * 0.08 : h * (1 - R() * 0.08)), 14 + R() * 40, "125,62,26", 0.6);
    for (let i = 0; i < 25; i++) blot(x0 + R() * w, y0 + R() * h, 8 + R() * 22, "120,58,24", 0.5);
    streaks(x0, y0, w, h * 0.3, 55, "110,52,22", true, 0.55);
    streaks(x0, y0 + h * 0.7, w, h * 0.3, 55, "110,52,22", true, 0.55);
    chips(x0, y0, w, h, 110, "#7b746b", "#85431d");
    speckle(x0, y0, w, h, 9000, ["rgba(0,0,0,0.12)", "rgba(255,255,255,0.08)", "rgba(90,45,20,0.25)"], 2);
  });
  // --- tub inside: bare steel gone brown, old paint flecks, caked dirt on the floor
  withRect("inner", (x0, y0, w, h) => {
    g.fillStyle = "#6f5b49"; g.fillRect(x0, y0, w, h);
    for (let i = 0; i < 60; i++) blot(x0 + R() * w, y0 + R() * h, 25 + R() * 70, R() < 0.5 ? "150,86,40" : "70,52,38", 0.35);
    for (let i = 0; i < 35; i++) blot(x0 + R() * w, y0 + R() * h * 0.2 + (R() < 0.5 ? 0 : h * 0.8), 20 + R() * 45, "90,118,78", 0.35);
    for (let i = 0; i < 40; i++) blot(x0 + R() * w, y0 + h * (0.34 + R() * 0.32), 20 + R() * 55, "44,32,24", 0.55);
    streaks(x0, y0, w, h, 70, "60,40,28", true, 0.35);
    chips(x0, y0, w, h, 60, "#5e7a52", "#2f241b");
    speckle(x0, y0, w, h, 9000, ["rgba(0,0,0,0.15)", "rgba(255,230,200,0.08)", "rgba(150,80,30,0.3)"], 2);
  });
  // --- frame steel: chipped dark paint over rust
  withRect("steel", (x0, y0, w, h) => {
    g.fillStyle = "#3a3f46"; g.fillRect(x0, y0, w, h);
    for (let i = 0; i < 24; i++) blot(x0 + R() * w, y0 + R() * h, 15 + R() * 50, "140,70,28", 0.55);
    for (let i = 0; i < 10; i++) blot(x0 + R() * w, y0 + R() * h, 10 + R() * 30, "110,115,120", 0.3);
    streaks(x0, y0, w, h, 50, "120,62,26", false, 0.6);
    streaks(x0, y0, w, h, 30, "20,22,26", false, 0.4);
    speckle(x0, y0, w, h, 2500, ["rgba(150,80,30,0.6)", "rgba(0,0,0,0.25)", "rgba(180,180,185,0.25)"], 2);
  });
  // --- tire rubber: cracked, dusty, with tread lugs at the top and bottom edges
  withRect("rubber", (x0, y0, w, h) => {
    g.fillStyle = "#222221"; g.fillRect(x0, y0, w, h);
    for (let i = 0; i < 30; i++) blot(x0 + R() * w, y0 + R() * h, 15 + R() * 40, "110,100,88", 0.22);
    const lug = w / 20, tread = h / 8;
    for (const [ty, th] of [[y0, tread], [y0 + h - tread, tread]]) {
      for (let i = 0; i < 20; i++) {
        g.fillStyle = i % 2 ? "#161615" : "#34322f";
        g.fillRect(x0 + i * lug, ty, lug, th);
      }
    }
    g.fillStyle = "#101010";
    g.fillRect(x0, y0 + tread, w, 3); g.fillRect(x0, y0 + h - tread - 3, w, 3);
    for (let i = 0; i < 40; i++) { g.fillStyle = "rgba(0,0,0,0.5)"; g.fillRect(x0 + R() * w, y0 + tread + R() * (h - 2 * tread), 6 + R() * 22, 1); }
    speckle(x0, y0, w, h, 2500, ["rgba(130,120,105,0.25)", "rgba(0,0,0,0.3)"], 2);
  });
  // --- worn wood grip
  withRect("wood", (x0, y0, w, h) => {
    g.fillStyle = "#7d5a38"; g.fillRect(x0, y0, w, h);
    for (let i = 0; i < 90; i++) { g.fillStyle = `rgba(${R() < 0.5 ? "50,32,16" : "170,130,90"},${0.15 + R() * 0.25})`; g.fillRect(x0, y0 + R() * h, w, 1 + R() * 3); }
    for (let i = 0; i < 18; i++) blot(x0 + R() * w, y0 + R() * h, 15 + R() * 35, "35,24,14", 0.4);
    for (let i = 0; i < 10; i++) blot(x0 + R() * w, y0 + R() * h, 15 + R() * 25, "200,170,120", 0.25);
    speckle(x0, y0, w, h, 1500, ["rgba(0,0,0,0.2)", "rgba(255,255,255,0.1)"], 2);
  });
  // --- wheel dish: rusty painted steel with five oval holes
  withRect("rim", (x0, y0, w, h) => {
    g.fillStyle = "#5d554b"; g.fillRect(x0, y0, w, h);
    for (let i = 0; i < 30; i++) blot(x0 + R() * w, y0 + R() * h, 15 + R() * 45, R() < 0.6 ? "145,78,32" : "88,60,40", 0.5);
    for (let i = 0; i < 8; i++) blot(x0 + R() * w, y0 + R() * h, 10 + R() * 30, "60,92,120", 0.25);
    streaks(x0, y0, w, h, 30, "120,60,26", true, 0.5);
    for (let k = 0; k < 5; k++) {
      const cx = x0 + w * (0.05 + 0.2 * k), cy = y0 + h * 0.5;
      g.fillStyle = "#8a4a22"; g.beginPath(); g.ellipse(cx, cy, 18, 62, 0, 0, 7); g.fill();
      g.fillStyle = "#0c0c0c"; g.beginPath(); g.ellipse(cx, cy, 13, 54, 0, 0, 7); g.fill();
    }
    speckle(x0, y0, w, h, 2000, ["rgba(0,0,0,0.25)", "rgba(200,140,90,0.2)"], 2);
  });
  // --- soil
  withRect("dirt", (x0, y0, w, h) => {
    g.fillStyle = "#594837"; g.fillRect(x0, y0, w, h);
    for (let i = 0; i < 60; i++) blot(x0 + R() * w, y0 + R() * h, 8 + R() * 30, R() < 0.5 ? "30,22,16" : "130,108,80", 0.4);
    for (let i = 0; i < 25; i++) blot(x0 + R() * w, y0 + R() * h, 4 + R() * 9, "145,140,130", 0.6);
    speckle(x0, y0, w, h, 3500, ["rgba(0,0,0,0.3)", "rgba(190,170,140,0.25)", "rgba(90,110,70,0.3)"], 3);
  });

  // --- rust-through holes in the tub floor, same spot outside and inside
  const jag = HOLES.map(() => Array.from({ length: 11 }, () => 0.7 + R() * 0.45));
  for (const rectName of ["outer", "inner"]) {
    const [x0, y0, w, h] = RECT[rectName];
    withRect(rectName, () => {
      HOLES.forEach((H) => {
        const cx = x0 + PAD + ((H.z + 0.4) / 1.0) * (w - 2 * PAD);
        const cy = y0 + PAD + (1 - (H.x + 0.6) / 1.2) * (h - 2 * PAD);
        const rz = H.rz * (w - 2 * PAD), rx = (H.rx / 1.2) * (h - 2 * PAD);
        blot(cx, cy, rz * 2.4, "120,56,20", 0.9);
        blot(cx, cy, rz * 1.7, "60,30,14", 0.8);
      });
    });
  }
  g.globalCompositeOperation = "destination-out";
  for (const rectName of ["outer", "inner"]) {
    const [x0, y0, w, h] = RECT[rectName];
    HOLES.forEach((H, hi) => {
      const cx = x0 + PAD + ((H.z + 0.4) / 1.0) * (w - 2 * PAD);
      const cy = y0 + PAD + (1 - (H.x + 0.6) / 1.2) * (h - 2 * PAD);
      const rz = H.rz * (w - 2 * PAD), rx = (H.rx / 1.2) * (h - 2 * PAD);
      g.beginPath();
      jag[hi].forEach((j, i) => {
        const a = (i / jag[hi].length) * Math.PI * 2;
        g.lineTo(cx + Math.cos(a) * rz * j, cy + Math.sin(a) * rx * j);
      });
      g.closePath();
      g.fillStyle = "#000"; g.fill();
    });
  }
  g.globalCompositeOperation = "source-over";

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

// ------------------------------------------------------------------- model
export default function make() {
  const material = new THREE.MeshStandardMaterial({ map: makeTexture(), roughness: 0.85, metalness: 0.15, alphaTest: 0.5 });
  const body = [];

  // tub
  const tub = buildTub();
  tub.geoms.forEach((g) => body.push(g));

  // soil heap left in the tub, hugging the floor
  {
    const geo = new THREE.IcosahedronGeometry(1, 1);
    const p = geo.attributes.position;
    const noise = (x, y, z) => Math.sin(x * 7.1 + z * 3.3) * 0.5 + Math.sin(z * 9.7 - y * 5.1 + 1.3) * 0.35 + Math.sin(x * 13.3 + y * 8.9) * 0.2;
    for (let i = 0; i < p.count; i++) {
      let x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      const d = 1 + 0.2 * noise(x, y, z);
      x *= 0.15 * d; y *= 0.1 * d; z *= 0.13 * d;
      x += 0.02; z += -0.11;
      y = Math.max(y + 0.33, tub.floorAt(z) + 0.004);
      p.setXYZ(i, x, y, z);
    }
    geo.computeVertexNormals();
    const uv = geo.attributes.uv;
    for (let i = 0; i < uv.count; i++) {
      uv.setXY(i, ...uvIn("dirt", (p.getX(i) + 0.2) / 0.4, (p.getZ(i) + 0.3) / 0.4));
    }
    body.push(geo);
  }

  // rails: handle, under the tub, up to the nose, down to the axle
  const AX = V(0.078, 0.175, 0.66);
  const railR = (sx, bentEnd) => {
    const P0 = V(0.27, 0.745, -0.9), Pb = V(0.19, 0.3, -0.27), Pc = V(0.15, 0.295, 0.28), Pe = V(0.085, 0.455, 0.585);
    let raw;
    if (!bentEnd) raw = [P0, Pb, Pc, Pe, AX.clone()];
    else {
      const dir = P0.clone().sub(Pb).normalize();
      const E1 = P0.clone().sub(dir.multiplyScalar(0.14));
      const E2 = E1.clone().add(V(0.075, -0.03, -0.065));
      raw = [E2, E1, Pb, Pc, Pe, AX.clone()];
    }
    raw = raw.map((q) => V(q.x * sx, q.y, q.z));
    return chamfer(raw, 0.06);
  };
  body.push(mapRect(tube(railR(1, false), 0.0165, 6), "steel"));
  body.push(mapRect(tube(railR(-1, true), 0.0165, 6), "steel"));

  // wooden grip on the right handle only; the left one is gone
  {
    const P0 = V(0.27, 0.745, -0.9), Pb = V(0.19, 0.3, -0.27);
    const dir = P0.clone().sub(Pb).normalize();
    const g0 = P0.clone().add(dir.clone().multiplyScalar(0.012));
    const g1 = P0.clone().sub(dir.clone().multiplyScalar(0.12));
    const g2 = P0.clone().sub(dir.clone().multiplyScalar(0.25));
    body.push(mapRect(tube([g2, g1, g0], [0.02, 0.0245, 0.021], 6), "wood"));
  }

  // rear cross bar, legs, low brace, feet
  body.push(mapRect(tube([V(-0.185, 0.297, -0.2), V(0.185, 0.297, -0.2)], 0.0145, 6), "steel"));
  body.push(mapRect(tube([V(0.185, 0.297, -0.2), V(0.2031, 0.13, -0.2725), V(0.215, 0.022, -0.32)], 0.0155, 6), "steel"));
  body.push(mapRect(tube([V(-0.185, 0.297, -0.2), V(-0.2031, 0.13, -0.2725), V(-0.285, 0.024, -0.35)], 0.0155, 6), "steel")); // bent leg
  body.push(mapRect(tube([V(-0.2031, 0.13, -0.2725), V(0.2031, 0.13, -0.2725)], 0.0125, 6), "steel"));
  {
    const f1 = new THREE.BoxGeometry(0.06, 0.012, 0.15); f1.translate(0.215, 0.006, -0.325);
    const f2 = new THREE.BoxGeometry(0.06, 0.012, 0.15); f2.rotateY(0.6); f2.translate(-0.292, 0.006, -0.355);
    body.push(mapRect(f1, "steel"), mapRect(f2, "steel"));
  }

  const bodyGeo = mergeGeometries(body.map(plain), false);
  const bodyMesh = new THREE.Mesh(bodyGeo, material);
  bodyMesh.name = "body";

  // wheel: flat-ish tire, dished rim with holes, axle
  const wheelParts = [];
  {
    const tire = new THREE.TorusGeometry(0.152, 0.05, 8, 20);
    tire.rotateY(Math.PI / 2);
    tire.scale(1.15, 1, 1);
    const p = tire.attributes.position, n = tire.attributes.normal;
    const FLOOR = -0.175;
    for (let i = 0; i < p.count; i++) {
      if (p.getY(i) < FLOOR) {
        p.setY(i, FLOOR);
        const nv = V(n.getX(i), n.getY(i), n.getZ(i)).multiplyScalar(0.35).add(V(0, -0.65, 0)).normalize();
        n.setXYZ(i, nv.x, nv.y, nv.z);
      }
    }
    wheelParts.push(mapRect(tire, "rubber"));
    for (const s of [1, -1]) {
      const d = new THREE.CylinderGeometry(0.05, 0.115, 0.03, 10, 1, false);
      d.rotateZ((-s * Math.PI) / 2);
      d.translate(s * 0.025, 0, 0);
      wheelParts.push(mapRect(d, "rim"));
    }
    const hub = new THREE.CylinderGeometry(0.03, 0.03, 0.18, 8);
    hub.rotateZ(Math.PI / 2);
    wheelParts.push(mapRect(hub, "steel"));
  }
  const wheelMesh = new THREE.Mesh(mergeGeometries(wheelParts.map(plain), false), material);
  wheelMesh.name = "wheel";
  wheelMesh.position.copy(AX).setX(0);

  const group = new THREE.Group();
  group.name = "wheelbarrow";
  group.add(bodyMesh, wheelMesh);
  return group;
}
