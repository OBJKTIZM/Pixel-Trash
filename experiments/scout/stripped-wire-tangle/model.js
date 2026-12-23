import * as THREE from "three";

// Stripped wire tangle: a flattened hank about 180 x 100 x 45 mm with loose ends off both short sides.
// Four 3-sided wires in lazy S-curves and figure-eights, two with peeled skins, and two wisps of lint.

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const R_SKIN = 2.9, R_CU = 1.8;           // circumradius, mm
const TEX = 512, PXMM = 2.1, ROW = 18;

// Control points in mm; the long way is X. n is the number of straight runs, split the run
// (and the one after it) where the skin is off. tipA: a bare copper end at the first point.
const WIRES = [
  { type: "cu", n: 23, pts: [[-128,2,-13],[-104,3,-32],[-72,10,-30],[-30,24,-10],[20,32,14],[58,22,34],[80,14,26],[84,14,6],[68,20,-7],[30,30,-3],[-16,28,8],[-54,16,27],[-78,12,17],[-74,14,-1],[-40,20,-9],[4,12,-2],[42,10,-20],[60,12,-30]] },
  { type: "black", tipA: true, n: 18, pts: [[122,2,10],[102,3,32],[70,10,32],[32,22,10],[-18,32,-18],[-62,22,-36],[-84,16,-22],[-80,16,-2],[-54,14,6],[-10,8,6],[30,10,-6],[62,8,-30],[76,7,-36]] },
  { type: "red", tipA: true, split: 12, n: 17, pts: [[104,2,-52],[90,4,-34],[60,14,-28],[20,24,-6],[-20,34,18],[-56,32,32],[-80,30,20],[-73,34,1],[-42,40,-8],[0,42,-3],[42,36,5],[68,22,3]] },
  { type: "grey", tipA: true, split: 5, n: 17, pts: [[-108,2,45],[-93,3,25],[-66,10,22],[-28,22,11],[10,28,-13],[44,30,-36],[72,24,-30],[78,26,-10],[60,34,5],[26,40,18],[-10,36,26],[-44,22,27],[-66,10,6]] },
];

// path:start
// a smooth curve through the points, cut into n runs: more joints where it bends
function strandPoints(w) {
  const P = w.pts, fine = [];
  const at = (i) => P[i] || (i < 0 ? P[0].map((v, k) => 2 * v - P[1][k]) : P[P.length - 1].map((v, k) => 2 * v - P[P.length - 2][k]));
  const mix = (a, b, ta, tb, t) => a.map((v, k) => v + (b[k] - v) * (t - ta) / (tb - ta));
  for (let i = 0; i < P.length - 1; i++) {
    const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    const step = (p, q) => Math.sqrt(Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]));
    const t1 = step(a, b), t2 = t1 + step(b, c), t3 = t2 + step(c, d);
    for (let j = i ? 1 : 0; j <= 24; j++) {
      const t = t1 + (t2 - t1) * j / 24;
      const ab = mix(a, b, 0, t1, t), bc = mix(b, c, t1, t2, t), cd = mix(c, d, t2, t3, t);
      const p = mix(mix(ab, bc, 0, t2, t), mix(bc, cd, t1, t3, t), t1, t2, t);
      p[1] = Math.max(2, p[1]);
      fine.push(p);
    }
  }
  const sub = (a, b) => a.map((v, k) => v - b[k]);
  const cost = [0];
  for (let i = 1; i < fine.length; i++) {
    const u = sub(fine[i], fine[i - 1]), l = Math.hypot(...u);
    let turn = 0;
    if (i > 1) {
      const v = sub(fine[i - 1], fine[i - 2]);
      turn = Math.acos(Math.min(1, (u[0] * v[0] + u[1] * v[1] + u[2] * v[2]) / (l * Math.hypot(...v))));
    }
    cost.push(cost[i - 1] + l + 50 * turn);
  }
  const out = [];
  for (let j = 0, i = 1; j <= w.n; j++) {
    const c = cost[cost.length - 1] * j / w.n;
    while (i < cost.length - 1 && cost[i] < c) i++;
    const f = (c - cost[i - 1]) / (cost[i] - cost[i - 1] || 1);
    out.push(fine[i - 1].map((v, k) => v + (fine[i][k] - v) * f));
  }
  // ease any joint sharper than 34 degrees into its neighbours
  const bend = (i) => {
    const u = sub(out[i], out[i - 1]), v = sub(out[i + 1], out[i]);
    return Math.acos(Math.min(1, (u[0] * v[0] + u[1] * v[1] + u[2] * v[2]) / (Math.hypot(...u) * Math.hypot(...v))));
  };
  for (let pass = 0; pass < 2500; pass++) {
    for (let i = 1; i < w.n; i++) {
      if (bend(i) > 34 * Math.PI / 180) out[i] = out[i].map((v, k) => v + 0.12 * ((out[i - 1][k] + out[i + 1][k]) / 2 - v));
    }
  }
  return out;
}

function layout() {
  return WIRES.map((w) => strandPoints({ ...w, pts: w.pts.map(([x, y, z]) => [x * 0.96, y, z * 1.12]) }));
}
// path:end

export default function make() {
  // ---------- texture helpers ----------
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = TEX;
  const ctx = canvas.getContext("2d");
  const hash = (x, y, z = 0) => {
    let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(z | 0, 1274126177);
    h = Math.imul(h ^ (h >>> 13), 1103515245);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  };
  const noise = (p, s) => {
    const x = p.x / s, y = p.y / s, z = p.z / s;
    const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z);
    const f = (t) => t * t * (3 - 2 * t);
    const u = f(x - i), v = f(y - j), w = f(z - k);
    const L = THREE.MathUtils.lerp;
    const c = (a, b, d) => hash(i + a, j + b, k + d);
    return L(L(L(c(0,0,0), c(1,0,0), u), L(c(0,1,0), c(1,1,0), u), v),
             L(L(c(0,0,1), c(1,0,1), u), L(c(0,1,1), c(1,1,1), u), v), w);
  };
  const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const mix = (c, d, t) => [c[0] + (d[0] - c[0]) * t, c[1] + (d[1] - c[1]) * t, c[2] + (d[2] - c[2]) * t];

  const BASE = { cu: [120, 87, 66], core: [126, 90, 69], black: [56, 54, 52], grey: [118, 115, 106], red: [116, 66, 53] };
  const INNER = { grey: [156, 148, 130], red: [150, 108, 90] };
  const DIRT = [88, 76, 60], GREEN = [86, 114, 98], DUST = [152, 137, 112];
  const copperEnds = [];   // world points where bare copper ends

  function paintColor(type, p, px, py) {
    let c = BASE[type].slice();
    // slow unevenness and fine grain
    const slow = (noise(p, 17) - 0.5) * 0.24 + (noise(p, 7) - 0.5) * 0.12;
    const grain = (hash(px >> 1, py >> 1, 7) - 0.5) * 0.11;
    if (type === "cu") c = mix(c, [92, 62, 48], smooth(0.45, 0.75, noise(p, 24)));
    else if (type !== "core") c = mix(c, DUST, 0.08 + 0.14 * smooth(0.45, 0.8, noise(p, 22)));
    c = c.map((v) => v * (1 + slow + grain));
    // green tarnish at the copper's ends
    if (type === "cu") {
      let d = 1e9;
      for (const e of copperEnds) d = Math.min(d, p.distanceTo(e));
      const n = noise(p, 3.5) * 0.6 + noise(p, 1.4) * 0.4;
      const g = smooth(24, 4, d + (0.5 - n) * 24);
      c = mix(c, mix(GREEN, [58, 82, 70], smooth(0.4, 0.7, noise(p, 2.5))), g * (0.55 + 0.45 * n));
    }
    // dirt caught in the middle
    const r = Math.hypot(p.x / 1.9, p.z);
    const dn = noise(p, 8) * 0.6 + noise(p, 3) * 0.4;
    const dirt = smooth(46, 12, r + (0.5 - dn) * 45);
    c = mix(c, DIRT, dirt * (type === "core" ? 0.2 : 0.8));
    if (type !== "core" && dirt > 0.25 && hash(px, py, 3) > 0.9) c = mix(c, [132, 120, 100], 0.3);
    return c;
  }

  // ---------- atlas ----------
  ctx.fillStyle = "rgb(120,85,62)";
  ctx.fillRect(0, 0, TEX, TEX);
  const paints = [];
  let cx = 2, cy = 2;
  function alloc(lenMm, h = ROW) {
    const w = Math.min(TEX - 4, Math.max(6, Math.ceil(lenMm * PXMM)));
    if (cx + w > TEX - 2) { cx = 2; cy += ROW + 4; }
    const r = { x: cx, y: cy, w, h };
    cx += w + 4;
    return r;
  }
  function paintRect(rect, fn) {
    const { x, y, w, h } = rect;
    const img = ctx.createImageData(w + 4, h + 4);
    for (let j = 0; j < h + 4; j++) for (let i = 0; i < w + 4; i++) {
      const s = Math.min(1, Math.max(0, (i - 2 + 0.5) / w));
      const t = Math.min(1, Math.max(0, (j - 2 + 0.5) / h));
      const c = fn(s, t, x + i - 2, y + j - 2);
      const o = (j * (w + 4) + i) * 4;
      img.data[o] = c[0]; img.data[o + 1] = c[1]; img.data[o + 2] = c[2]; img.data[o + 3] = 255;
    }
    ctx.putImageData(img, x - 2, y - 2);
  }
  const uv = (r, s, t) => [(r.x + s * r.w) / TEX, 1 - (r.y + t * r.h) / TEX];

  // ---------- geometry ----------
  const buckets = { cu: { p: [], n: [], u: [] }, skin: { p: [], n: [], u: [] }, lint: { p: [], n: [], u: [] } };
  function tri(b, ps, ns, us) {
    for (let i = 0; i < 3; i++) {
      b.p.push(ps[i].x, ps[i].y, ps[i].z);
      b.n.push(ns[i].x, ns[i].y, ns[i].z);
      b.u.push(us[i][0], us[i][1]);
    }
  }
  // triangle wound so that it faces "out"
  function face(b, ps, ns, us) {
    const n = ps[1].clone().sub(ps[0]).cross(ps[2].clone().sub(ps[0]));
    const want = ns[0].clone().add(ns[1]).add(ns[2]);
    if (n.dot(want) < 0) tri(b, [ps[0], ps[2], ps[1]], [ns[0], ns[2], ns[1]], [us[0], us[2], us[1]]);
    else tri(b, ps, ns, us);
  }

  const segs = [], caps = [], flaps = [];
  layout().forEach((path, wi) => {
    const w = WIRES[wi];
    const P = path.map(([x, y, z]) => V(x, y, z));
    const N = P.length - 1;
    const d = [];
    for (let i = 0; i < N; i++) d.push(P[i + 1].clone().sub(P[i]).normalize());
    // swept unit rings, mitred at every corner
    const up = V(0, 1, 0).addScaledVector(d[0], -d[0].y).normalize();
    const side = d[0].clone().cross(up).normalize();
    let ring = [90, 210, 330].map((a) => up.clone().multiplyScalar(Math.sin(a * Math.PI / 180)).addScaledVector(side, Math.cos(a * Math.PI / 180)));
    const rings = [ring], radial = [ring.map((v) => v.clone())];
    for (let i = 1; i <= N; i++) {
      const din = d[i - 1];
      const nb = i < N ? din.clone().add(d[i]).normalize() : din.clone();
      ring = ring.map((o) => o.clone().addScaledVector(din, -o.dot(nb) / din.dot(nb)));
      rings.push(ring);
      radial.push(ring.map((o) => o.clone().addScaledVector(nb, -o.dot(nb)).normalize()));
    }
    const kind = [];
    for (let i = 0; i < N; i++) kind.push(w.type === "cu" || (w.tipA && i === 0) ? "cu" : w.type);
    if (w.type === "cu") copperEnds.push(P[0], P[N]);
    else if (w.tipA) copperEnds.push(P[0]);
    for (let i = 0; i < N; i++) {
      const R = kind[i] === "cu" ? R_CU : R_SKIN;
      const seg = { p0: P[i], p1: P[i + 1], o0: rings[i], o1: rings[i + 1], n0: radial[i], n1: radial[i + 1], R, type: kind[i] };
      // at the split: bare core over two runs, a short skin curled off each cut end
      if (w.split === i || w.split + 1 === i) {
        segs.push({ ...seg, R: R_CU, type: "core" });
        const first = w.split === i, at = first ? i : i + 1;
        const len = Math.min(17, P[i].distanceTo(P[i + 1]) * 0.6);
        flaps.push({ p: P[at], ring: rings[at], dir: first ? d[i] : d[i].clone().negate(), len, sgn: first ? 1 : -1, type: w.type });
      } else segs.push(seg);
    }
    // ends
    const end = (i, ringI, dir, R, type) => caps.push({ pts: rings[ringI].map((o) => P[ringI].clone().addScaledVector(o, R)), dir, type, p: P[ringI] });
    end(0, 0, d[0].clone().negate(), kind[0] === "cu" ? R_CU : R_SKIN, kind[0]);
    end(N, N, d[N - 1].clone(), kind[N - 1] === "cu" ? R_CU : R_SKIN, kind[N - 1]);
    if (w.tipA) end(1, 1, d[0].clone().negate(), R_SKIN, w.type);
  });

  // wire segments
  for (const s of segs) {
    const rect = alloc(s.p0.distanceTo(s.p1));
    const a = [0, 1, 2].map((k) => s.p0.clone().addScaledVector(s.o0[k], s.R));
    const b = [0, 1, 2].map((k) => s.p1.clone().addScaledVector(s.o1[k], s.R));
    const bk = s.type === "cu" || s.type === "core" ? buckets.cu : buckets.skin;
    for (let k = 0; k < 3; k++) {
      const m = (k + 1) % 3;
      const ua = uv(rect, 0, k / 3), ub = uv(rect, 1, k / 3), uc = uv(rect, 1, (k + 1) / 3), ud = uv(rect, 0, (k + 1) / 3);
      face(bk, [a[k], b[k], b[m]], [s.n0[k], s.n1[k], s.n1[m]], [ua, ub, uc]);
      face(bk, [a[k], b[m], a[m]], [s.n0[k], s.n1[m], s.n0[m]], [ua, uc, ud]);
    }
    paints.push(() => paintRect(rect, (u, t, px, py) => {
      const k = Math.min(2, Math.floor(t * 3)), f = t * 3 - k;
      const off = s.o0[k].clone().lerp(s.o0[(k + 1) % 3], f);
      const p = s.p0.clone().lerp(s.p1, u).addScaledVector(off, s.R);
      const c = paintColor(s.type, p, px, py);
      // soft light on the upper side, shade below
      const ny = off.normalize().y;
      return c.map((v) => v * (1 + 0.1 * ny));
    }));
  }

  // peeled skins: short open half-tubes, square cut, curling away from the core
  for (const s of flaps) {
    let top = 0;
    for (let k = 1; k < 3; k++) if (s.ring[k].y > s.ring[top].y) top = k;
    const across = s.dir.clone().cross(V(0, 1, 0)).normalize();
    if (across.z < 0) across.negate();
    across.multiplyScalar(s.sgn);
    // the two upper faces of the tube's end, as four points across
    const [a0, a1, a2] = [(top + 2) % 3, top, (top + 1) % 3].map((k) => s.ring[k]);
    const start = [a0, a0.clone().lerp(a1, 0.67), a1.clone().lerp(a2, 0.33), a2];
    const turn = Math.sign(V(0, 1, 0).cross(across).dot(s.dir) || 1);
    const STEPS = 2, rings = [], mids = [];
    for (let j = 0; j <= STEPS; j++) {
      const t = j / STEPS;
      const mid = s.p.clone().addScaledVector(s.dir, s.len * (t - 0.12 * t * t))
        .addScaledVector(across, 5 * t * t).add(V(0, 1.5 * t * t, 0));
      mids.push(mid);
      const roll = new THREE.Quaternion().setFromAxisAngle(s.dir, turn * 0.6 * t);
      rings.push(start.map((o) => {
        const q = o.clone();
        // past the first ring the cut is square, not on the mitre's slant
        if (j) q.addScaledVector(s.dir, -q.dot(s.dir)).normalize().multiplyScalar(1.4);
        return mid.clone().addScaledVector(q.applyQuaternion(roll), R_SKIN);
      }));
    }
    const norm = (j, k) => rings[j][k].clone().sub(mids[j]).normalize();
    const rect = alloc(s.len);
    for (let j = 0; j < STEPS; j++) for (let k = 0; k < 3; k++) {
      const a = rings[j][k], b = rings[j + 1][k], c = rings[j + 1][k + 1], e = rings[j][k + 1];
      const ua = uv(rect, j / STEPS, k / 3), ub = uv(rect, (j + 1) / STEPS, k / 3), uc = uv(rect, (j + 1) / STEPS, (k + 1) / 3), ue = uv(rect, j / STEPS, (k + 1) / 3);
      face(buckets.skin, [a, b, c], [norm(j, k), norm(j + 1, k), norm(j + 1, k + 1)], [ua, ub, uc]);
      face(buckets.skin, [a, c, e], [norm(j, k), norm(j + 1, k + 1), norm(j, k + 1)], [ua, uc, ue]);
    }
    paints.push(() => paintRect(rect, (u, t, px, py) => {
      const p = s.p.clone().addScaledVector(s.dir, s.len * u);
      const c = paintColor(s.type, p, px, py);
      // the cut edges show the paler inside of the skin
      const n = (noise(V(px, py, 0), 5) - 0.5) * 0.12;
      const e = Math.max(smooth(0.36, 0.47, Math.abs(t - 0.5) + n), smooth(0.76, 0.96, u + n * 2));
      return mix(c, INNER[s.type].map((v) => v * (0.93 + 0.14 * hash(px, py, 11))), e * 0.85);
    }));
  }

  // wire ends
  for (const c of caps) {
    const rect = alloc(12);
    const bk = c.type === "cu" ? buckets.cu : buckets.skin;
    face(bk, c.pts, [c.dir, c.dir, c.dir], [uv(rect, 0.5, 0), uv(rect, 0, 1), uv(rect, 1, 1)]);
    paints.push(() => paintRect(rect, (u, t, px, py) => {
      const col = paintColor(c.type, c.p, px, py);
      return c.type === "cu" ? mix(col, GREEN, 0.4) : col.map((v) => v * 0.72);
    }));
  }
  paints.forEach((f) => f());

  // ---------- lint ----------
  const top = cy + ROW + 6;
  const LW = 220, LH = Math.min(170, TEX - top - 2);
  ctx.clearRect(0, top - 2, LW + 8, TEX - top + 2);
  let seed = 5;
  const rnd = () => hash(seed++, 91, 17);
  ctx.save();
  ctx.translate(4 + LW / 2, top + LH / 2);
  const rx = LW / 2 - 4, ry = LH / 2 - 4;
  const tones = ["#66645f", "#74726c", "#56544e", "#7d7b73", "#48463f"];
  const tone = () => tones[(rnd() * tones.length) | 0];
  for (let i = 0; i < 340; i++) {
    const a = rnd() * 6.283, q = rnd() * 0.62;
    ctx.fillStyle = tone();
    ctx.beginPath();
    ctx.arc(Math.cos(a) * rx * q, Math.sin(a) * ry * q * 0.6, 1 + rnd() * 3.5, 0, 6.283);
    ctx.fill();
  }
  ctx.lineWidth = 1.8;
  for (let i = 0; i < 120; i++) {
    const a = rnd() * 6.283, q = rnd() * 0.55;
    const x = Math.cos(a) * rx * q, y = Math.sin(a) * ry * q * 0.6;
    const ex = x + Math.cos(a) * rx * 0.4 + (rnd() - 0.5) * 40, ey = y + (rnd() - 0.5) * 50;
    ctx.strokeStyle = tone();
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + (rnd() - 0.5) * 50, y + (rnd() - 0.5) * 40, ex, ey);
    ctx.stroke();
  }
  ctx.restore();
  // two small wisps caught among the wires
  const lintRect = { x: 4, y: top, w: LW, h: LH };
  const wisp = (pts) => {
    const [a, b, c, d] = pts.map(([x, y, z]) => V(x, y, z));
    const n = V(0, 1, 0.15).normalize();
    face(buckets.lint, [a, b, c], [n, n, n], [uv(lintRect, 0, 0), uv(lintRect, 1, 0), uv(lintRect, 1, 1)]);
    face(buckets.lint, [a, c, d], [n, n, n], [uv(lintRect, 0, 0), uv(lintRect, 1, 1), uv(lintRect, 0, 1)]);
  };
  wisp([[-42, 27, -14], [-2, 33, -20], [-6, 23, 20], [-44, 34, 16]]);
  wisp([[10, 17, -20], [52, 27, -10], [46, 16, 24], [4, 26, 18]]);

  // ---------- assemble ----------
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  const mats = {
    cu: new THREE.MeshStandardMaterial({ map, roughness: 0.52, metalness: 0.25 }),
    skin: new THREE.MeshStandardMaterial({ map, roughness: 0.66, metalness: 0, side: THREE.DoubleSide }),
    lint: new THREE.MeshStandardMaterial({ map, roughness: 1, metalness: 0, side: THREE.DoubleSide, alphaTest: 0.5 }),
  };
  const group = new THREE.Group();
  let minY = Infinity;
  const box = new THREE.Box3();
  for (const [name, b] of Object.entries(buckets)) {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(b.p.map((v) => v / 1000), 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(b.n, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(b.u, 2));
    const m = new THREE.Mesh(g, mats[name]);
    m.name = { cu: "bare-copper", skin: "insulation", lint: "lint" }[name];
    m.castShadow = m.receiveShadow = true;
    group.add(m);
    g.computeBoundingBox();
    box.union(g.boundingBox);
    minY = Math.min(minY, g.boundingBox.min.y);
  }
  const c = box.getCenter(V(0, 0, 0));
  for (const m of group.children) m.geometry.translate(-c.x, -minY, -c.z);
  return group;
}
