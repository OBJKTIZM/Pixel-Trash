import * as THREE from "three";

const TEX = 2048;

function rng(seed) {
  return () => {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ---------- shape ----------
// cross-section (z, y), bottom back -> front -> top -> back
const LOOP = [
  [-0.455, 0.0], [0.455, 0.0], [0.505, 0.13], [0.525, 0.43], [0.505, 0.71], [0.43, 0.855],
  [0.15, 0.9], [-0.18, 0.895], [-0.425, 0.855], [-0.5, 0.71], [-0.515, 0.4],
];
const N = LOOP.length;
const ARC = [0];
for (let k = 1; k <= N; k++) {
  const a = LOOP[k - 1], b = LOOP[k % N];
  ARC.push(ARC[k - 1] + Math.hypot(b[0] - a[0], b[1] - a[1]));
}
const S = 2030 / ARC[N];            // strip scale, px per metre
const XMIN = -0.66;
const STRIP_H = Math.ceil(1.32 * S);

// stations across the width: x, type, sag (0..1)
const ST = [
  { x: -0.56, t: "end" }, { x: -0.5, t: "belly" },
  { x: -0.425, t: "strap" }, { x: -0.385, t: "strap" },
  { x: -0.265, t: "belly" },
  { x: -0.145, t: "strap" }, { x: -0.105, t: "strap" },
  { x: 0.01, t: "belly" },
  { x: 0.125, t: "strap" }, { x: 0.165, t: "strap" },
  { x: 0.32, t: "sag", g: 0.7 }, { x: 0.45, t: "sag", g: 1.0 }, { x: 0.54, t: "end", g: 0.85 },
];

const LEDGE = {
  1: { 3: 0.025, 4: -0.035, 10: -0.03 },
  4: { 2: 0.02, 3: -0.055, 4: 0.025, 9: -0.04, 10: 0.02 },
  7: { 2: -0.035, 3: 0.03, 4: -0.045, 10: -0.045 },
};

function bodyRings() {
  const r = rng(11);
  // shared pull of each strap across the loop, so both its edges stay parallel
  const rings = ST.map(() => []);
  for (let i = 0; i < ST.length; i++) {
    const st = ST[i];
    for (let k = 0; k < N; k++) {
      let [z, y] = LOOP[k];
      z *= 0.885;
      let x = st.x;
      const side = Math.sign(z);
      const bottom = k < 2;
      const top = k >= 5 && k <= 8;
      if (st.t === "strap") {
        z *= 0.925;
        if (!bottom) y = y * 0.955;
      } else if (st.t === "belly") {
        z *= 1.0 + (r() - 0.45) * 0.085;
        if (!bottom) y += (r() - 0.42) * (top ? 0.07 : 0.05);
        x += (r() - 0.5) * 0.04;
        // real ledges and hollows where the layers slipped
        const step = LEDGE[i]?.[k];
        if (step) z += side * step;
      } else if (st.t === "end") {
        z *= 0.9 + (r() - 0.5) * 0.06;
        if (!bottom) y = y * 0.94 + (r() - 0.5) * 0.035 + 0.008;
        x += (r() - 0.5) * 0.035;
      }
      if (st.g !== undefined) {
        const g = st.g;
        // the loose side: slumps down and spreads out
        const spread = [0.025, 0.03, 0.055, 0.052, 0.02, -0.0, 0, 0, 0.0, 0.018, 0.048][k];
        z += side * spread * g;
        const drop = y > 0.8 ? 0.115 : y > 0.6 ? 0.09 : y > 0.3 ? 0.055 : y > 0.05 ? 0.02 : 0;
        y -= drop * g;
        x += (y < 0.55 && y > 0.05 ? 0.045 : 0) * g;
        if (st.t === "sag") {
          z += side * (r() - 0.45) * 0.05;
          if (!bottom) y += (r() - 0.5) * 0.06;
          x += (r() - 0.5) * 0.03;
        }
      }
      if (bottom) {
        // uneven foot line
        if (st.t !== "strap") z += side * (r() - 0.35) * 0.05;
        y = 0;
      }
      rings[i].push(new THREE.Vector3(x, y, z));
    }
  }
  return rings;
}

// ---------- geometry helpers ----------
class Tris {
  constructor() { this.t = []; }
  tri(a, b, c, ua, ub, uc) { this.t.push([[a, b, c], [ua, ub, uc]]); }
  quad(a, b, c, d, ua, ub, uc, ud, alt) {
    if (alt) { this.tri(a, b, d, ua, ub, ud); this.tri(b, c, d, ub, uc, ud); }
    else { this.tri(a, b, c, ua, ub, uc); this.tri(a, c, d, ua, uc, ud); }
  }
  geometry(crease = 38) {
    const cos = Math.cos((crease * Math.PI) / 180);
    const key = (p) => `${p.x.toFixed(4)},${p.y.toFixed(4)},${p.z.toFixed(4)}`;
    const map = new Map();
    const faces = this.t.map(([p]) => {
      const n = new THREE.Vector3().subVectors(p[1], p[0]).cross(new THREE.Vector3().subVectors(p[2], p[0]));
      return { n, u: n.clone().normalize() };
    });
    this.t.forEach(([p], f) => p.forEach((v) => {
      const k = key(v);
      if (!map.has(k)) map.set(k, []);
      map.get(k).push(f);
    }));
    const pos = [], nor = [], uv = [];
    this.t.forEach(([p, u], f) => {
      for (let j = 0; j < 3; j++) {
        const n = new THREE.Vector3();
        for (const g of map.get(key(p[j]))) if (faces[g].u.dot(faces[f].u) > cos) n.add(faces[g].n);
        n.normalize();
        pos.push(p[j].x, p[j].y, p[j].z);
        nor.push(n.x, n.y, n.z);
        uv.push(u[j][0] / TEX, 1 - u[j][1] / TEX);
      }
    });
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
    geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    return geo;
  }
}

// end faces: px per metre and placement in the texture
const ES = 540;
const END_Y = 720;
const endUV = (p, right) => {
  const o = right ? 680 : 0;
  const h = right ? -p.z : p.z;
  return [o + (h + 0.63) * ES, END_Y + (0.96 - p.y) * ES];
};

function body(T) {
  const R = bodyRings();
  for (let i = 0; i < ST.length - 1; i++) {
    for (let k = 0; k < N; k++) {
      const k2 = (k + 1) % N;
      const uv = (ii, kk) => [ARC[kk] * S, (ST[ii].x - XMIN) * S];
      T.quad(R[i][k], R[i + 1][k], R[i + 1][k2], R[i][k2],
        uv(i, k), uv(i + 1, k), uv(i + 1, k + 1), uv(i, k + 1), (i + k) % 2 === 1);
    }
  }
  // lumpy end faces
  for (const right of [false, true]) {
    const ring = R[right ? ST.length - 1 : 0];
    const inner = right
      ? [[0.655, 0.2, 0.25], [0.605, 0.21, -0.22], [0.555, 0.53, -0.2], [0.615, 0.48, 0.17]]
      : [[-0.59, 0.22, -0.24], [-0.545, 0.24, 0.2], [-0.6, 0.62, 0.23], [-0.54, 0.6, -0.2]];
    const inn = inner.map(([x, y, z]) => new THREE.Vector3(x, y, z));
    const v2 = (p) => new THREE.Vector2(p.z, p.y);
    const contour = ring.map(v2);
    let hole = inn.slice();
    if (THREE.ShapeUtils.isClockWise(contour) === THREE.ShapeUtils.isClockWise(hole.map(v2))) hole.reverse();
    const all = ring.concat(hole);
    const faces = THREE.ShapeUtils.triangulateShape(contour.slice(), [hole.map(v2)]);
    faces.push([N, N + 1, N + 2], [N, N + 2, N + 3]);
    for (const f of faces) {
      let [a, b, c] = f.map((j) => all[j]);
      const nx = (b.y - a.y) * (c.z - a.z) - (b.z - a.z) * (c.y - a.y);
      if ((nx > 0) !== right) [b, c] = [c, b];
      T.tri(a, b, c, endUV(a, right), endUV(b, right), endUV(c, right));
    }
  }
  return R;
}

// ---------- loose pieces ----------
// swatches for the bottle meshes: [x, y, w, h]
const SW = {
  green: [0, 1340, 500, 330],
  clear: [520, 1340, 500, 330],
  cap: [1040, 1340, 120, 120],
  strap: [1180, 1340, 500, 60],
};

// loose bottle: 8-sided rings [centre, halfWidth, halfThick], crushed flat first, then shoulder and neck
function bottle(T, rings, sw, endCap) {
  const P = 8;
  const axis = rings[rings.length - 1][0].clone().sub(rings[0][0]).normalize();
  const wide = new THREE.Vector3().crossVectors(new THREE.Vector3(0, 1, 0), axis).normalize();
  const thick = new THREE.Vector3().crossVectors(axis, wide).normalize();
  const ang = (j) => ((j + 0.5) / P) * Math.PI * 2;
  const V = rings.map(([c, w, h]) => Array.from({ length: P }, (_, j) =>
    c.clone().addScaledVector(wide, Math.cos(ang(j)) * w).addScaledVector(thick, Math.sin(ang(j)) * h)));
  const uv = (i, j) => [sw[0] + 2 + (i / (rings.length - 1)) * (sw[2] - 4), sw[1] + 4 + (j / P) * (sw[3] - 8)];
  for (let i = 0; i < rings.length - 1; i++) {
    for (let j = 0; j < P; j++) {
      const j2 = (j + 1) % P;
      T.quad(V[i][j], V[i][j2], V[i + 1][j2], V[i + 1][j], uv(i, j), uv(i, j + 1), uv(i + 1, j + 1), uv(i + 1, j));
    }
  }
  if (endCap) {
    const e = V[V.length - 1];
    const eu = (j) => [sw[0] + sw[2] * 0.6 + Math.cos(ang(j)) * 30, sw[1] + sw[3] * 0.5 + Math.sin(ang(j)) * 30];
    for (let j = 1; j < P - 1; j++) T.tri(e[0], e[j], e[j + 1], eu(0), eu(j), eu(j + 1));
  }
}

function capGeo(centre, axis, radius, height) {
  const T = new Tris();
  const a = axis.clone().normalize();
  const u = new THREE.Vector3().crossVectors(new THREE.Vector3(0, 1, 0), a).normalize();
  const v = new THREE.Vector3().crossVectors(a, u).normalize();
  const ring = (d, rr) => Array.from({ length: 10 }, (_, i) => {
    const t = (i / 10) * Math.PI * 2;
    return centre.clone().addScaledVector(a, d).addScaledVector(u, Math.cos(t) * rr).addScaledVector(v, Math.sin(t) * rr);
  });
  const lo = ring(0, radius), hi = ring(height, radius * 0.94);
  const c = SW.cap;
  for (let i = 0; i < 10; i++) {
    const j = (i + 1) % 10;
    const x0 = c[0] + 10 + i * 10, x1 = x0 + 10;
    T.quad(lo[i], lo[j], hi[j], hi[i], [x0, c[1] + 100], [x1, c[1] + 100], [x1, c[1] + 70], [x0, c[1] + 70]);
  }
  const tu = (i) => [c[0] + 60 + Math.cos((i / 10) * 6.283) * 30, c[1] + 35 + Math.sin((i / 10) * 6.283) * 30];
  for (let i = 1; i < 9; i++) T.tri(hi[0], hi[i], hi[i + 1], tu(0), tu(i), tu(i + 1));
  return T.geometry(40);
}

// ragged film shreds (alpha cut), each a bent strip of two quads
const FILM = [[1360, 720], [1530, 720], [1700, 720], [1870, 720], [1360, 1030], [1530, 1030]];
const FW = 160, FH = 290;

function shred(T, idx, a, b, midA, midB, endA, endB) {
  const [x, y] = FILM[idx];
  const ua = [x, y + 4], ub = [x + FW, y + 4];
  const uma = [x, y + FH * 0.48], umb = [x + FW, y + FH * 0.48];
  const uea = [x, y + FH], ueb = [x + FW, y + FH];
  T.quad(a, midA, midB, b, ua, uma, umb, ub);
  T.quad(midA, endA, endB, midB, uma, uea, ueb, umb);
}

// ---------- paint ----------
function paint() {
  const cv = document.createElement("canvas");
  cv.width = cv.height = TEX;
  const g = cv.getContext("2d");
  const r = rng(5);
  const rand = (a, b) => a + r() * (b - a);

  const dab = (x, y, rad, col, a) => {
    const gr = g.createRadialGradient(x, y, 0, x, y, rad);
    gr.addColorStop(0, `rgba(${col},${a})`);
    gr.addColorStop(0.55, `rgba(${col},${a * 0.7})`);
    gr.addColorStop(1, `rgba(${col},0)`);
    g.fillStyle = gr;
    g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  };
  // soft stroke with tapered ends
  const stroke = (x, y, ang, len, w, col, a, bend = 0) => {
    const n = Math.ceil(len / (w * 0.35));
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      const aa = ang + bend * (t - 0.5);
      x += Math.cos(aa) * (len / n);
      y += Math.sin(aa) * (len / n);
      dab(x, y, w * (0.25 + 0.75 * Math.sin(Math.PI * (0.06 + 0.88 * t))), col, a);
    }
  };

  const GAP = "#565a50";
  g.fillStyle = "#a9aba1";
  g.fillRect(0, 0, TEX, TEX);

  const pick = (a) => a[Math.floor(r() * a.length)];
  const CLEAR = [[154, 166, 162], [161, 171, 165], [148, 161, 159], [166, 173, 167], [156, 169, 163]];
  const GREEN = [[126, 142, 114], [134, 147, 118], [119, 136, 112]];
  const MILK = [[183, 183, 170], [188, 186, 172]];
  const CAPS = ["#56708c", "#9a5a50", "#56708c", "#bdbaa8", "#647758", "#bdbaa8"];
  const LABELS = [[96, 122, 146], [153, 96, 84], [178, 171, 146]];
  const rgb = (c, f = 1, a = 1) => `rgba(${c[0] * f | 0},${c[1] * f | 0},${c[2] * f | 0},${a})`;

  const line = (pts, w, col) => {
    g.strokeStyle = col;
    g.lineWidth = w;
    g.lineCap = "round";
    g.beginPath();
    pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
    g.stroke();
  };

  // one squashed bottle (or milk jug), crisp, no halo. f darkens the buried layers
  const squashed = (cx, cy, ang, s, f, type) => {
    const jug = type === "milk";
    const len = (jug ? rand(0.27, 0.3) : rand(0.22, 0.3)) * s;
    const wid = (jug ? rand(0.13, 0.15) : rand(0.07, 0.09)) * s;
    const L = len / 2, W = wid / 2, n = 0.0155 * s;
    const col = pick(type === "milk" ? MILK : type === "green" ? GREEN : CLEAR);
    const j = (k = 0.16) => rand(-k, k) * W;
    const top = L * (jug ? 0.68 : 0.72);
    g.save();
    g.translate(cx, cy);
    g.rotate(ang);
    const path = new Path2D();
    path.moveTo(-L + W * 0.25, -W * 0.9);
    path.lineTo(-L * 0.5, -W + j());
    path.lineTo(-L * 0.08, -W * (jug ? 0.95 : 0.74) + j());
    path.lineTo(L * 0.32, -W + j());
    path.quadraticCurveTo(L * 0.62, -W * 0.82, top - L * 0.02, -n * 1.05);
    path.lineTo(L * 0.96, -n);
    path.lineTo(L * 0.96, n);
    path.lineTo(top - L * 0.02, n * 1.05);
    path.quadraticCurveTo(L * 0.6, W * 0.85, L * 0.3, W + j());
    path.lineTo(-L * 0.05, W * (jug ? 0.95 : 0.76) + j());
    path.lineTo(-L * 0.55, W + j());
    path.lineTo(-L + W * 0.25, W * 0.92);
    path.quadraticCurveTo(-L - W * 0.12, W * 0.55, -L + W * 0.12, W * 0.1);
    path.quadraticCurveTo(-L - W * 0.16, -W * 0.55, -L + W * 0.25, -W * 0.9);
    path.closePath();
    // the thin gap round it: crisp, widest underneath
    g.save();
    g.rotate(-ang);
    g.translate(1.5, 2.5);
    g.rotate(ang);
    g.strokeStyle = g.fillStyle = "rgba(48,52,42,0.72)";
    g.lineWidth = 3;
    g.fill(path);
    g.stroke(path);
    g.restore();
    g.fillStyle = rgb(col, f);
    g.fill(path);
    g.save();
    g.clip(path);
    // rounded flanks: the side towards the light is paler
    const flip = r() < 0.5 ? 1 : -1;
    const gr = g.createLinearGradient(0, -W * flip, 0, W * flip);
    gr.addColorStop(0, "rgba(226,236,230,0.34)");
    gr.addColorStop(0.4, "rgba(226,236,230,0)");
    gr.addColorStop(0.62, "rgba(46,58,52,0)");
    gr.addColorStop(1, "rgba(46,58,52,0.42)");
    g.fillStyle = gr;
    g.fillRect(-L - W, -W * 1.4, len + wid, wid * 1.4);
    g.strokeStyle = `rgba(52,62,56,0.2)`;
    g.lineWidth = 3;
    g.stroke(path);
    // torn faded label band
    if (!jug && r() < 0.16) {
      const lc = pick(LABELS), x0 = -L * rand(0.35, 0.55), x1 = x0 + L * rand(0.5, 0.75);
      g.fillStyle = rgb(lc, f, 0.85);
      g.beginPath();
      for (let i = 0; i <= 5; i++) g.lineTo(x0 + rand(-0.07, 0.07) * L, -W * 1.3 + (i / 5) * wid * 1.3);
      for (let i = 5; i >= 0; i--) g.lineTo(x1 + rand(-0.09, 0.09) * L, -W * 1.3 + (i / 5) * wid * 1.3);
      g.fill();
      line([[x0 + L * 0.1, -W * 0.25], [x1 - L * 0.12, -W * 0.22]], W * 0.22, rgb([200, 198, 182], f, 0.6));
      line([[x0 + L * 0.14, W * 0.25], [x1 - L * 0.22, W * 0.27]], W * 0.1, rgb([200, 198, 182], f, 0.55));
    }
    // long sharp creases: dark fold, pale lip
    const creases = jug ? 2 : 3 + Math.floor(r() * 2);
    for (let i = 0; i < creases; i++) {
      const x = rand(-L * 0.9, L * 0.25), y = rand(-W * 0.85, W * 0.85);
      const a = rand(-0.75, 0.75) + (r() < 0.25 ? 1.3 : 0), l = rand(0.3, 0.75) * len;
      const mx = x + Math.cos(a) * l * 0.5 + rand(-4, 4), my = y + Math.sin(a) * l * 0.5 + rand(-4, 4);
      const pts = [[x, y], [mx, my], [mx + Math.cos(a + rand(-0.6, 0.6)) * l * 0.45, my + Math.sin(a + rand(-0.6, 0.6)) * l * 0.45]];
      line(pts, 1.5, "rgba(54,68,62,0.55)");
      line(pts.map(([px, py]) => [px + 0.8, py + 2.2]), 1.7, "rgba(222,234,229,0.45)");
    }
    // small pale highlights
    if (!jug) for (let i = 0; i < 3; i++) {
      const x = rand(-L * 0.8, L * 0.45), y = -flip * rand(0.15, 0.65) * W;
      line([[x, y], [x + rand(5, 13), y + rand(-3, 3)]], rand(2, 4), "rgba(232,241,237,0.72)");
    }
    if (jug) {
      // handle opening and a moulded panel
      g.fillStyle = rgb([128, 130, 116], f);
      g.beginPath();
      g.ellipse(L * 0.28, -W * 0.34, L * 0.19, W * 0.14, 0.25, 0, 6.3);
      g.fill();
      g.strokeStyle = "rgba(98,98,84,0.35)";
      g.lineWidth = 2;
      g.strokeRect(-L * 0.68, -W * 0.55, L * 0.68, W * 1.15);
    }
    g.restore();
    // neck: thread ring and collar
    for (const [t, c] of [[0.77, "rgba(230,238,232,0.6)"], [0.82, "rgba(52,64,58,0.55)"], [0.87, "rgba(230,238,232,0.5)"]]) {
      line([[L * t, -n], [L * t + 1, n]], 1.8, c);
    }
    g.fillStyle = rgb(col, f * 1.08);
    g.fillRect(L * 0.91, -n * 1.3, 4, n * 2.6);
    if (r() < 0.7) {
      const cc = pick(CAPS);
      g.fillStyle = cc;
      g.fillRect(L * 0.95, -n * 1.12, n * 1.5, n * 2.24);
      g.fillStyle = `rgba(30,30,24,${f < 1 ? 0.45 : 0.08})`;
      g.fillRect(L * 0.95, -n * 1.12, n * 1.5, n * 2.24);
      for (let k = -2; k <= 2; k++) line([[L * 0.95 + 2, k * n * 0.42], [L * 0.95 + n * 1.3, k * n * 0.42]], 1, "rgba(40,36,28,0.4)");
    }
    g.restore();
  };

  // pack a region edge to edge: three overlapping layers, any direction
  const pack = (x0, y0, w, h, s) => {
    g.save();
    g.beginPath();
    g.rect(x0, y0, w, h);
    g.clip();
    g.fillStyle = GAP;
    g.fillRect(x0, y0, w, h);
    for (const [step, f] of [[0.1, 0.62], [0.11, 0.8], [0.122, 1]]) {
      const d = step * s, cells = [];
      for (let x = x0; x < x0 + w + d; x += d) for (let y = y0; y < y0 + h + d; y += d) {
        cells.push([x + rand(-0.4, 0.4) * d, y + rand(-0.4, 0.4) * d, r()]);
      }
      cells.sort((a, b) => a[2] - b[2]);
      for (const [x, y] of cells) {
        const q = r();
        squashed(x, y, rand(0, 6.283), s, f, q < 0.04 ? "milk" : q < 0.25 ? "green" : "clear");
      }
    }
    g.restore();
  };

  // big soft areas of dust or dirt: a few wide washes broken up by smaller ones
  const cloud = (x, y, rad, col, a) => {
    dab(x, y, rad, col, a);
    for (let i = 0; i < 9; i++) {
      dab(x + rand(-0.7, 0.7) * rad, y + rand(-0.7, 0.7) * rad, rad * rand(0.2, 0.45), col, a * 0.55);
    }
  };
  const DIRT = "90,68,46", DUST = "168,150,118";

  // ----- the strip (bottom, front, top, back); canvas x = round the bale, y = across it -----
  const aF = ARC[1] * S, aT = ARC[5] * S, aB = ARC[8] * S, aEnd = ARC[N] * S;
  const colX = (x) => (x - XMIN) * S;
  pack(0, 0, Math.ceil(aEnd) + 8, STRIP_H, S);

  // top: chalked by the sun, then dust and brown dirt lying in wide patches
  for (let i = 0; i < 260; i++) {
    const x = rand(aT - 30, aB + 30), y = rand(0, STRIP_H);
    const edge = Math.min(1, Math.max(0.15, Math.min(x - (aT - 30), aB + 30 - x) / 140));
    dab(x, y, rand(45, 100), "210,207,192", 0.09 * edge);
  }
  for (let i = 0; i < 16; i++) cloud(rand(aT, aB), rand(0, STRIP_H), rand(70, 130), DUST, 0.24);
  for (let i = 0; i < 9; i++) cloud(rand(aT, aB), rand(0, STRIP_H), rand(60, 110), DIRT, 0.3);
  // foot: a deep ragged bank of dirt, thinning upward
  const footBand = (at, dir) => {
    for (let y = -20; y < STRIP_H + 20; y += 34) {
      const high = rand(0.55, 1.35);
      cloud(at + dir * rand(0, 20), y + rand(-15, 15), rand(75, 105) * high, DIRT, 0.66);
      cloud(at + dir * rand(50, 110) * high, y + rand(-15, 15), rand(45, 85), DIRT, 0.26);
    }
  };
  footBand(aF, 1);
  footBand(aEnd, -1);
  // washed down the faces from the gaps, soft ends
  for (let i = 0; i < 18; i++) {
    const front = i % 2 === 0;
    const h = rand(0.35, 0.78) * S;
    const x = front ? aF + h : aEnd - h, y = rand(20, STRIP_H - 20);
    const len = rand(70, 180);
    for (let t = 0; t < 1; t += 0.05) {
      dab(x + (front ? -1 : 1) * t * len, y + Math.sin(t * 5 + i) * 3 + rand(-3, 3), (1 - t) * 16 + 7, DIRT, 0.19 * (1 - t * 0.7));
    }
  }
  // underside
  g.fillStyle = "rgba(84,68,48,0.55)";
  g.fillRect(0, 0, aF, STRIP_H);
  g.fillRect(aEnd, 0, TEX - aEnd, STRIP_H);

  // where the lost strap lay: a faint pressed stripe
  const ghost = colX(0.415);
  for (let x = aF + 40; x < aEnd - 40; x += 9) dab(x, ghost + rand(-3, 3), 20, "196,196,182", 0.1);

  // the three straps left, each with a thin dark gap beside it
  for (const sx of [-0.405, -0.125, 0.145]) {
    const y = colX(sx), h = 0.04 * S;
    g.fillStyle = "rgba(36,36,28,0.7)";
    g.fillRect(0, y - h * 0.5 - 4, TEX, h + 9);
    g.fillStyle = "#484c4a";
    g.fillRect(0, y - h * 0.5, TEX, h);
    g.fillStyle = "rgba(196,196,184,0.42)";
    g.fillRect(0, y - h * 0.5 + 2, TEX, 3);
    g.fillStyle = "rgba(20,20,18,0.45)";
    g.fillRect(0, y + h * 0.5 - 4, TEX, 4);
    for (let i = 0; i < 90; i++) dab(rand(0, TEX), y + rand(-7, 7), rand(5, 20), r() < 0.55 ? "108,78,54" : "150,150,140", 0.3);
  }

  // ----- end faces -----
  for (const right of [false, true]) {
    const o = right ? 680 : 0;
    const w = 1.26 * ES, h = 0.97 * ES;
    pack(o, END_Y, w, h, ES);
    g.save();
    g.beginPath();
    g.rect(o, END_Y, w, h);
    g.clip();
    const floor = END_Y + 0.96 * ES;
    for (let i = 0; i < 70; i++) dab(o + rand(0, w), END_Y + rand(0, 0.24 * ES), rand(45, 90), "210,207,192", 0.08);
    for (let i = 0; i < 5; i++) cloud(o + rand(0, w), END_Y + rand(0, 0.3 * ES), rand(70, 130), DUST, 0.24);
    for (let i = 0; i < 2; i++) cloud(o + rand(0, w), END_Y + rand(0.05, 0.3) * ES, rand(60, 100), DIRT, 0.28);
    for (let x = -20; x < w + 20; x += 34) {
      const high = rand(0.55, 1.35);
      cloud(o + x, floor - rand(0, 20), rand(75, 105) * high, DIRT, 0.66);
      cloud(o + x, floor - rand(50, 110) * high, rand(45, 85), DIRT, 0.26);
    }
    g.restore();
  }

  // ----- swatches for loose bottles: u = crushed middle, shoulder, neck -----
  for (const [name, col] of [["green", GREEN[1]], ["clear", CLEAR[1]]]) {
    const [x, y, w, h] = SW[name];
    g.save();
    g.beginPath();
    g.rect(x, y, w, h);
    g.clip();
    g.fillStyle = rgb(col);
    g.fillRect(x, y, w, h);
    for (let i = 0; i < 26; i++) dab(x + rand(0, w), y + rand(0, h), rand(30, 70), r() < 0.5 ? "54,66,56" : "220,232,226", 0.16);
    // torn label round the crushed part
    g.fillStyle = name === "green" ? "rgba(178,171,146,0.85)" : "rgba(96,122,146,0.85)";
    g.beginPath();
    for (let i = 0; i <= 8; i++) g.lineTo(x + w * 0.09 + rand(-8, 8), y + (i / 8) * h);
    for (let i = 8; i >= 0; i--) g.lineTo(x + w * 0.27 + rand(-10, 10), y + (i / 8) * h);
    g.fill();
    for (let i = 0; i < 20; i++) {
      const px = x + rand(0, w * 0.6), py = y + rand(0, h), a = rand(-0.8, 0.8), l = rand(50, 130);
      const pts = [[px, py], [px + Math.cos(a) * l * 0.5, py + Math.sin(a) * l * 0.5 + rand(-9, 9)], [px + Math.cos(a) * l, py + Math.sin(a) * l]];
      line(pts, 2, "rgba(54,68,62,0.55)");
      line(pts.map(([qx, qy]) => [qx + 1, qy + 3]), 2.4, "rgba(222,234,229,0.55)");
    }
    for (let i = 0; i < 16; i++) {
      const px = x + rand(0, w * 0.65), py = y + rand(0, h);
      line([[px, py], [px + rand(8, 24), py + rand(-4, 4)]], rand(3, 6), "rgba(232,241,237,0.7)");
    }
    // shoulder rib, thread rings and collar
    for (const [t, cw, c] of [[0.36, 5, "rgba(226,236,230,0.55)"], [0.375, 4, "rgba(46,58,52,0.4)"], [0.69, 5, "rgba(46,58,52,0.4)"],
      [0.74, 8, "rgba(230,238,232,0.6)"], [0.8, 7, "rgba(46,58,52,0.5)"], [0.85, 8, "rgba(230,238,232,0.6)"], [0.9, 7, "rgba(46,58,52,0.5)"], [0.94, 14, "rgba(230,238,232,0.45)"]]) {
      g.fillStyle = c;
      g.fillRect(x + t * w, y, cw, h);
    }
    for (let i = 0; i < 30; i++) dab(x + Math.pow(r(), 2) * w * 0.5, y + rand(0, h), rand(20, 45), DIRT, 0.14);
    g.restore();
  }
  {
    const [x, y, w, h] = SW.cap;
    g.fillStyle = "#94524a";
    g.fillRect(x, y, w, h);
    for (let i = 0; i < 25; i++) dab(x + rand(0, w), y + rand(0, h), rand(8, 24), r() < 0.5 ? "200,170,150" : "86,66,44", 0.25);
    for (let i = 0; i < 20; i++) {
      g.fillStyle = "rgba(40,20,16,0.28)";
      g.fillRect(x + 10 + i * 5, y + 70, 2, 30);
    }
    g.strokeStyle = "rgba(50,28,22,0.45)";
    g.lineWidth = 3;
    g.beginPath();
    g.arc(x + 60, y + 35, 21, 0, 6.29);
    g.stroke();
  }
  {
    const [x, y, w, h] = SW.strap;
    g.fillStyle = "#484c4a";
    g.fillRect(x, y, w, h);
    g.fillStyle = "rgba(196,196,184,0.42)";
    g.fillRect(x, y + 4, w, 5);
    g.fillStyle = "rgba(20,20,18,0.45)";
    g.fillRect(x, y + h - 9, w, 6);
    for (let i = 0; i < 30; i++) dab(x + rand(20, w - 20), y + h / 2 + rand(-6, 6), rand(8, 22), "108,78,54", 0.35);
  }

  // ----- film shreds (ragged, with holes) -----
  const FCOL = ["164,168,156", "158,162,150", "116,128,104", "170,170,158", "160,164,154", "122,134,142"];
  FILM.forEach(([x, y], i) => {
    g.clearRect(x - 5, y, FW + 10, FH + 5);
    g.fillStyle = `rgba(${FCOL[i]},0.03)`;
    g.fillRect(x - 5, y, FW + 10, FH + 5);
    g.save();
    g.beginPath();
    g.moveTo(x + 4, y);
    g.lineTo(x + FW - 4, y);
    // ragged right side, forked tongues, ragged left side
    g.lineTo(x + FW - rand(2, 16), y + FH * 0.22);
    g.lineTo(x + FW - rand(20, 36), y + FH * 0.31);
    g.lineTo(x + FW - rand(4, 20), y + FH * 0.5);
    g.lineTo(x + FW - rand(10, 30), y + FH * 0.74);
    g.lineTo(x + FW * rand(0.66, 0.8), y + FH * rand(0.9, 1));
    g.lineTo(x + FW * rand(0.55, 0.62), y + FH * rand(0.55, 0.68));
    g.lineTo(x + FW * rand(0.42, 0.5), y + FH * rand(0.74, 0.84));
    g.lineTo(x + FW * rand(0.24, 0.34), y + FH * rand(0.92, 1));
    g.lineTo(x + rand(16, 36), y + FH * 0.66);
    g.lineTo(x + rand(2, 18), y + FH * 0.45);
    g.lineTo(x + rand(20, 34), y + FH * 0.27);
    g.closePath();
    g.clip();
    g.fillStyle = `rgb(${FCOL[i]})`;
    g.fillRect(x, y, FW, FH);
    for (let k = 0; k < 13; k++) {
      const px = x + rand(20, FW - 20), py = y + rand(0, FH * 0.6), a = Math.PI / 2 + rand(-0.35, 0.35), l = rand(60, 150);
      stroke(px, py, a, l, rand(4, 9), "70,72,58", 0.17);
      stroke(px + 9, py, a, l, rand(4, 8), "224,226,214", 0.18);
    }
    for (let k = 0; k < 34; k++) dab(x + rand(0, FW), y + FH * rand(0.5, 1), rand(10, 32), DIRT, 0.2);
    g.restore();
  });

  // fine grain over everything
  const img = g.getImageData(0, 0, TEX, TEX);
  const d = img.data;
  const nr = rng(99);
  const W2 = TEX / 2;
  const noise = new Float32Array(W2 * W2);
  for (let i = 0; i < noise.length; i++) noise[i] = (nr() - 0.5) * 17;
  for (let y = 0; y < TEX; y++) for (let x = 0; x < TEX; x++) {
    const p = (y * TEX + x) * 4;
    if (d[p + 3] < 200) continue;
    const n = noise[(y >> 1) * W2 + (x >> 1)];
    d[p] += n; d[p + 1] += n; d[p + 2] += n;
  }
  g.putImageData(img, 0, 0);
  return cv;
}

export default function make() {
  const tex = new THREE.CanvasTexture(paint());
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.66, metalness: 0 });
  const filmMat = new THREE.MeshStandardMaterial({
    map: tex, roughness: 0.55, metalness: 0, side: THREE.DoubleSide, alphaTest: 0.5,
  });
  const group = new THREE.Group();
  group.name = "plastic bale";

  const T = new Tris();
  const R = body(T);
  const V = (x, y, z) => new THREE.Vector3(x, y, z);

  // real bottles breaking the outline
  // slid out at the foot of the loose side: flat middle, shoulder, neck, cap
  const neckEnd = V(0.692, 0.022, 0.522);
  const neckDir = V(0.82, 0, 0.57).normalize();
  bottle(T, [
    [V(0.47, 0.03, 0.37), 0.062, 0.016],
    [V(0.615, 0.038, 0.47), 0.043, 0.04],
    [V(0.665, 0.023, 0.503), 0.0155, 0.0155],
    [neckEnd, 0.0145, 0.0145],
  ], SW.green, false);
  // one squeezed up out of the slumped top
  bottle(T, [
    [V(0.23, 0.765, 0.07), 0.068, 0.018],
    [V(0.385, 0.858, -0.015), 0.045, 0.041],
    [V(0.437, 0.882, -0.043), 0.0165, 0.0165],
    [V(0.482, 0.903, -0.067), 0.0155, 0.0155],
  ], SW.clear, true);

  const cap = new THREE.Mesh(capGeo(neckEnd.clone().addScaledVector(neckDir, -0.006), neckDir, 0.019, 0.024), mat);
  cap.name = "cap";

  // film shreds, rooted on the bale
  const F = new Tris();
  const on = (i, k, t = 0, u = 0) => {
    // point on the body between stations i..i+1 and loop points k..k+1
    const a = R[i][k].clone().lerp(R[i + 1][k], t);
    const b = R[i][(k + 1) % N].clone().lerp(R[i + 1][(k + 1) % N], t);
    return a.lerp(b, u);
  };
  const off = (p, x, y, z) => p.clone().add(V(x, y, z));
  { // top front edge, left
    const a = on(3, 5, 0.3), b = on(4, 5, 0.1);
    shred(F, 0, a, b, off(on(3, 4, 0.3, 0.3), 0, 0, 0.035), off(on(4, 4, 0.1, 0.35), 0, 0, 0.03),
      off(on(3, 3, 0.45, 0.8), -0.02, 0, 0.04), off(on(4, 3, 0.1, 0.75), 0.0, 0, 0.055));
  }
  { // out of the loose side, front
    const a = on(9, 4, 0.55), b = on(10, 4, 0.3);
    shred(F, 1, a, b, off(on(9, 3, 0.55, 0.45), 0, 0, 0.05), off(on(10, 3, 0.3, 0.5), 0.02, 0, 0.055),
      off(on(9, 2, 0.65, 0.55), 0.02, -0.02, 0.06), off(on(10, 2, 0.35, 0.6), 0.04, 0, 0.075));
  }
  { // slumped right end, hanging off the top edge
    const a = on(11, 5, 1, 0.3), b = on(11, 6, 1, 0.1);
    shred(F, 2, a, b, V(0.66, 0.54, a.z - 0.02), V(0.65, 0.56, b.z - 0.01), V(0.675, 0.33, a.z), V(0.69, 0.36, b.z - 0.02));
  }
  { // back top edge
    const a = on(7, 8, 0.6), b = on(6, 8, 0.2);
    shred(F, 5, a, b, off(on(7, 9, 0.6, 0.1), 0, 0, -0.035), off(on(6, 9, 0.2, 0.15), 0, 0, -0.03),
      off(on(7, 9, 0.6, 0.85), 0.02, 0, -0.045), off(on(6, 10, 0.2, 0.05), -0.01, 0, -0.04));
  }

  // the snapped strap: comes out from under the loose side and curls on the ground
  {
    const s = SW.strap;
    const path = [V(0.36, 0.003, 0.4), V(0.385, 0.004, 0.53), V(0.45, 0.006, 0.565), V(0.53, 0.038, 0.57)];
    const hw = 0.015;
    const side = path.map((p, i) => {
      const d = path[Math.min(i + 1, path.length - 1)].clone().sub(path[Math.max(i - 1, 0)]);
      return V(d.z, 0, -d.x).normalize().multiplyScalar(hw);
    });
    for (let i = 0; i < path.length - 1; i++) {
      const u0 = s[0] + (i / 3) * s[2], u1 = s[0] + ((i + 1) / 3) * s[2];
      F.quad(path[i].clone().sub(side[i]), path[i].clone().add(side[i]),
        path[i + 1].clone().add(side[i + 1]), path[i + 1].clone().sub(side[i + 1]),
        [u0, s[1]], [u0, s[1] + s[3]], [u1, s[1] + s[3]], [u1, s[1]]);
    }
  }

  const main = new THREE.Mesh(T.geometry(34), mat);
  main.name = "bale";
  const film = new THREE.Mesh(F.geometry(60), filmMat);
  film.name = "film";
  for (const m of [main, film, cap]) { m.castShadow = true; m.receiveShadow = true; group.add(m); }
  return group;
}
