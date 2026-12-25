import * as THREE from "three";

// Petrol chainsaw, found junk. Built facing +X (bar forward, -Z = pull-start side),
// then turned so the pull-start side looks at +Z.

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const S = 1024;

// ---------- the bar's frame ----------
const BAR_A = Math.atan2(0.061, 0.368);
const BAR_ROOT = V(-0.012, 0.107, 0.036);
const BU = V(Math.cos(BAR_A), -Math.sin(BAR_A), 0);
const BV = V(Math.sin(BAR_A), Math.cos(BAR_A), 0);
const barP = (u, v, z = 0) => BAR_ROOT.clone().addScaledVector(BU, u).addScaledVector(BV, v).add(V(0, 0, z));
const EXIT = V(0.014, 0.102, 0); // where the bar leaves the body

// ---------- texture areas [x, y, w, h] and what world box each shows ----------
const R = {
  left:    { r: [4, 4, 504, 404],   u: [0.06, -0.26], v: [-0.01, 0.23] },
  right:   { r: [516, 4, 504, 404], u: [-0.26, 0.06], v: [-0.01, 0.23] },
  top:     { r: [332, 420, 352, 200], u: [0.06, -0.26], v: [-0.09, 0.09] },
  end:     { r: [696, 420, 320, 200], u: [-0.09, 0.09], v: [-0.01, 0.23] },
  starter: { r: [4, 420, 316, 316], u: [-0.044, -0.196], v: [0.019, 0.171] },
  grey:    { r: [332, 632, 104, 108] },
  capface: { r: [444, 632, 76, 108] },
  clutch:  { r: [528, 632, 156, 108], u: [-0.086, 0.048], v: [0.044, 0.158] },
  fin:     { r: [696, 632, 100, 108] },
  steel:   { r: [808, 632, 100, 108] },
  broke:   { r: [920, 632, 96, 108] },
  bar:     { r: [4, 752, 1016, 180], u: [-0.02, 0.41], v: [-0.04, 0.04] },
  chain:   { r: [0, 944, 1024, 56] },
};

function planar(reg, a, b) {
  const [x, y, w, h] = reg.r;
  const s = THREE.MathUtils.clamp((a - reg.u[0]) / (reg.u[1] - reg.u[0]), 0, 1);
  const t = THREE.MathUtils.clamp((b - reg.v[0]) / (reg.v[1] - reg.v[0]), 0, 1);
  return [x + s * w, y + (1 - t) * h];
}
// body paint: pick the view the face looks to
function boxPaint(p, n) {
  const ax = Math.abs(n.x), ay = Math.abs(n.y), az = Math.abs(n.z);
  if (az >= ax && az >= ay) return planar(n.z < 0 ? R.left : R.right, p.x, p.y);
  if (ay >= ax) return planar(R.top, p.x, p.z);
  return planar(R.end, n.x > 0 ? -p.z : p.z, p.y);
}
// a plain swatch, sampled by position so the grain keeps one scale
const swatch = (reg) => (p, n) => {
  const [x, y, w, h] = reg.r;
  const ax = Math.abs(n.x), ay = Math.abs(n.y), az = Math.abs(n.z);
  let a, b;
  if (az >= ax && az >= ay) { a = p.x; b = p.y; } else if (ay >= ax) { a = p.x; b = p.z; } else { a = p.z; b = p.y; }
  const f = (t, len) => { const m = ((t / len) % 2 + 2) % 2; return m > 1 ? 2 - m : m; };
  return [x + 4 + f(a, (w - 8) / 1300) * (w - 8), y + 4 + f(b, (h - 8) / 1300) * (h - 8)];
};

// ---------- geometry collector ----------
class Bag {
  constructor() { this.pos = []; this.nor = []; this.uv = []; }
  tri(p, n, uvf) {
    const fn = p[1].clone().sub(p[0]).cross(p[2].clone().sub(p[0])).normalize();
    for (let i = 0; i < 3; i++) {
      this.pos.push(p[i].x, p[i].y, p[i].z);
      const nn = n ? n[i] : fn;
      this.nor.push(nn.x, nn.y, nn.z);
      const [px, py] = uvf(p[i], fn, i);
      this.uv.push(px / S, 1 - py / S);
    }
  }
  quad(a, b, c, d, uvf, n) {
    this.tri([a, b, c], n && [n[0], n[1], n[2]], uvf);
    this.tri([a, c, d], n && [n[0], n[2], n[3]], uvf);
  }
  geo() {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(this.nor, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(this.uv, 2));
    return g;
  }
}

// extruded outline: pts in (U,V), counter-clockwise, thickness along U x V
function slab(bag, pts, O, U, W, t, uvf, opt = {}) {
  const N = U.clone().cross(W).normalize();
  const at = (p, s) => O.clone().addScaledVector(U, p[0]).addScaledVector(W, p[1]).addScaledVector(N, s * t / 2);
  const faces = THREE.ShapeUtils.triangulateShape(pts.map((p) => new THREE.Vector2(p[0], p[1])), []);
  for (const f of faces) {
    let [a, b, c] = f;
    const area = (pts[b][0] - pts[a][0]) * (pts[c][1] - pts[a][1]) - (pts[b][1] - pts[a][1]) * (pts[c][0] - pts[a][0]);
    if (area < 0) [b, c] = [c, b];
    if (!opt.noFront) bag.tri([at(pts[a], 1), at(pts[b], 1), at(pts[c], 1)], null, uvf);
    if (!opt.noBack) bag.tri([at(pts[a], -1), at(pts[c], -1), at(pts[b], -1)], null, uvf);
  }
  for (let i = 0; i < pts.length; i++) {
    const j = (i + 1) % pts.length;
    if (opt.skip && opt.skip.includes(i)) continue;
    const u = opt.rim ? opt.rim(i) || uvf : uvf;
    bag.quad(at(pts[i], 1), at(pts[i], -1), at(pts[j], -1), at(pts[j], 1), u);
  }
}

// round part along an axis: profile [[distance, radius]], optional flat end
function lathe(bag, c, axis, profile, sides, uvf, capUv, phase = 0) {
  const ax = axis.clone().normalize();
  const e1 = (Math.abs(ax.y) < 0.9 ? V(0, 1, 0) : V(1, 0, 0)).cross(ax).normalize();
  const e2 = ax.clone().cross(e1);
  const dir = (j) => { const a = phase + (j / sides) * Math.PI * 2; return e1.clone().multiplyScalar(Math.cos(a)).addScaledVector(e2, Math.sin(a)); };
  const P = (i, j) => c.clone().addScaledVector(ax, profile[i][0]).addScaledVector(dir(j), profile[i][1]);
  for (let i = 0; i < profile.length - 1; i++) {
    const dd = profile[i + 1][0] - profile[i][0], dr = profile[i + 1][1] - profile[i][1];
    const N = (j) => dir(j).multiplyScalar(dd).addScaledVector(ax, -dr).normalize();
    for (let j = 0; j < sides; j++)
      bag.quad(P(i, j), P(i, j + 1), P(i + 1, j + 1), P(i + 1, j), uvf, [N(j), N(j + 1), N(j + 1), N(j)]);
  }
  const L = profile.length - 1;
  for (let j = 1; j < sides - 1; j++) bag.tri([P(L, 0), P(L, j), P(L, j + 1)], [ax, ax, ax], capUv || uvf);
}

// swept oval tube; radii per point [inPlane, across]
function tube(bag, path, radii, side, sides, uvf, caps = false, phase = 0) {
  const rings = path.map((p, i) => {
    const a0 = path[Math.max(0, i - 1)], a1 = path[Math.min(path.length - 1, i + 1)];
    const T = p.clone().sub(a0).normalize().add(a1.clone().sub(p).normalize()).normalize();
    const b = side.clone().addScaledVector(T, -side.dot(T)).normalize();
    const a = b.clone().cross(T);
    const [ra, rb] = radii[i];
    return Array.from({ length: sides }, (_, j) => {
      const th = phase + (j / sides) * Math.PI * 2;
      return {
        p: p.clone().addScaledVector(a, ra * Math.cos(th)).addScaledVector(b, rb * Math.sin(th)),
        n: a.clone().multiplyScalar(Math.cos(th) / ra).addScaledVector(b, Math.sin(th) / rb).normalize(),
      };
    });
  });
  for (let i = 0; i < rings.length - 1; i++)
    for (let j = 0; j < sides; j++) {
      const k = (j + 1) % sides;
      const q = [rings[i][j], rings[i][k], rings[i + 1][k], rings[i + 1][j]];
      bag.quad(q[0].p, q[1].p, q[2].p, q[3].p, uvf, q.map((v) => v.n));
    }
  if (caps) {
    const A = rings[0], B = rings[rings.length - 1];
    for (let j = 1; j < sides - 1; j++) {
      bag.tri([A[0].p, A[j + 1].p, A[j].p], null, uvf);
      bag.tri([B[0].p, B[j].p, B[j + 1].p], null, uvf);
    }
  }
}

// rounded body built from cross-sections along X: [x, bottom, top, halfWidth, topRound, bottomChamfer]
function loft(bag, secs, uvf, openBottom = false) {
  const k = Math.SQRT1_2;
  const ring = ([x, yb, yt, hw, c, cb]) => [
    [-(hw - c), yt, 0, 1], [hw - c, yt, 0, 1], [hw - c + c * k, yt - c + c * k, k, k], [hw, yt - c, 1, 0],
    [hw, yb + cb, 1, 0], [hw - cb, yb, 0, -1], [-(hw - cb), yb, 0, -1], [-hw, yb + cb, -1, 0],
    [-hw, yt - c, -1, 0], [-(hw - c) - c * k, yt - c + c * k, -k, k],
  ].map(([z, y, nz, ny]) => ({ p: V(x, y, z), nz, ny }));
  const rings = secs.map(ring).map((r) => (openBottom ? r.filter((_, j) => j !== 5 && j !== 6) : r));
  const N = rings[0].length;
  rings.forEach((r, i) => r.forEach((v, j) => {
    const a = rings[Math.max(0, i - 1)][j].p, b = rings[Math.min(rings.length - 1, i + 1)][j].p;
    const dx = b.x - a.x, slope = ((b.y - a.y) * v.ny + (b.z - a.z) * v.nz) / dx;
    v.n = V(-THREE.MathUtils.clamp(slope, -1.2, 1.2), v.ny, v.nz).normalize();
  }));
  for (let i = 0; i < rings.length - 1; i++)
    for (let j = 0; j < N; j++) {
      if (openBottom && j === 4) continue;
      const m = (j + 1) % N;
      const q = [rings[i][j], rings[i][m], rings[i + 1][m], rings[i + 1][j]];
      bag.quad(q[0].p, q[1].p, q[2].p, q[3].p, uvf, q.map((v) => v.n));
    }
  const A = rings[0], B = rings[rings.length - 1];
  for (let j = 1; j < N - 1; j++) {
    bag.tri([A[0].p, A[j + 1].p, A[j].p], null, uvf);
    bag.tri([B[0].p, B[j].p, B[j + 1].p], null, uvf);
  }
}

// ---------- chain ----------
const CH = { lo: 0.0055, hi: 0.0150, in: -0.004, half: 0.0048, pitch: 0.039 };

function chainSamples() {
  const nose = 0.368, hb = 0.036, hn = 0.032;
  const half = (u) => hb + (hn - hb) * THREE.MathUtils.clamp(u / nose, 0, 1);
  const pts = []; // {p, r}
  const n1 = 40;
  for (let i = 0; i <= n1; i++) { const u = (i / n1) * nose; pts.push({ p: barP(u, half(u)), r: BV.clone() }); }
  for (let i = 1; i <= 24; i++) {
    const a = Math.PI / 2 - (i / 24) * Math.PI;
    const r = BU.clone().multiplyScalar(Math.cos(a)).addScaledVector(BV, Math.sin(a));
    pts.push({ p: barP(nose, 0).addScaledVector(r, hn), r });
  }
  // the slack loop: off the groove, down, flat on the ground, back up into the clutch
  const down = BV.clone().negate();
  const ctrl = [
    [barP(nose, -hn), down],
    [barP(0.315, -0.034), down],
    [V(0.245, 0.026, 0.004), V(0, -0.75, -0.66)],
    [V(0.19, 0.0048, -0.056), V(0, 0, -1)],
    [V(0.125, 0.0048, -0.09), V(0, 0, -1)],
    [V(0.062, 0.0048, -0.078), V(-0.3, 0, -1)],
    [V(0.042, 0.016, -0.032), V(-0.8, -0.4, -0.5)],
    [V(0.03, 0.050, 0.018), V(-1, -0.2, -0.1)],
    [V(-0.004, 0.072, 0.036), V(-0.2, -1, 0)],
  ];
  const curve = new THREE.CatmullRomCurve3(ctrl.map((c) => c[0]), false, "centripetal");
  const m = 14;
  for (let i = 0; i < ctrl.length - 1; i++)
    for (let j = 1; j <= m; j++) {
      const t = j / m;
      const p = curve.getPoint((i + t) / (ctrl.length - 1));
      if (p.y < 0.0048) p.y = 0.0048;
      const r = ctrl[i][1].clone().normalize().lerp(ctrl[i + 1][1].clone().normalize(), t).normalize();
      pts.push({ p, r, slack: i >= 1 });
    }
  let s = 0;
  pts.forEach((q, i) => { if (i) s += q.p.distanceTo(pts[i - 1].p); q.s = s; });
  return { pts, len: s };
}

function chain(bag) {
  const { pts, len } = chainSamples();
  const n = Math.round(len / CH.pitch), step = len / n;
  const at = (s) => {
    let i = 1;
    while (i < pts.length - 1 && pts[i].s < s) i++;
    const a = pts[i - 1], b = pts[i], t = (s - a.s) / (b.s - a.s || 1);
    const p = a.p.clone().lerp(b.p, t);
    const T = pts[Math.min(pts.length - 1, i + 1)].p.clone().sub(pts[Math.max(0, i - 2)].p).normalize();
    if (b.p.distanceTo(a.p) > 1e-6) T.lerp(b.p.clone().sub(a.p).normalize(), 0.5).normalize();
    const r = a.r.clone().lerp(b.r, t);
    r.addScaledVector(T, -r.dot(T)).normalize();
    const w = T.clone().cross(r).normalize();
    return { p, r, w, slack: !!b.slack };
  };
  const F = Array.from({ length: n + 1 }, (_, i) => at(i * step));
  const [rx, ry, rw, rh] = R.chain.r;
  const uvAt = (s, h) => () => [rx + (s / len) * rw, ry + rh - 3 - ((h - CH.in) / (CH.hi - CH.in)) * (rh - 6)];
  const { in: I, lo, hi } = CH;
  for (let k = 0; k < n; k++) {
    // over the nose a tooth gets one extra corner, so the outline stays round
    const turn = !F[k].slack && !F[k + 1].slack && F[k].r.angleTo(F[k + 1].r) > 0.6;
    const parts = turn ? 2 : 1;
    for (let part = 0; part < parts; part++) {
      const t0 = part / parts, t1 = (part + 1) / parts;
      const a = part ? at((k + t0) * step) : F[k], b = part < parts - 1 ? at((k + t1) * step) : F[k + 1];
      const h0 = lo + (hi - lo) * t0, h1 = lo + (hi - lo) * t1;
      const q = (verts) => {
        const p = verts.map(([end, h, side]) => {
          const f = end ? b : a;
          const v = f.p.clone().addScaledVector(f.r, h).addScaledVector(f.w, side * CH.half);
          if (v.y < 0) v.y = 0;
          return v;
        });
        const uv = verts.map(([end, h]) => uvAt((k + (end ? t1 : t0)) * step, h)());
        for (const ids of [[0, 1, 2], [0, 2, 3]]) {
          let c = 0;
          bag.tri(ids.map((i) => p[i]), null, () => uv[ids[c++]]);
        }
      };
      q([[0, I, 1], [1, I, 1], [1, h1, 1], [0, h0, 1]]);
      q([[1, I, -1], [0, I, -1], [0, h0, -1], [1, h1, -1]]);
      q([[0, h0, 1], [1, h1, 1], [1, h1, -1], [0, h0, -1]]);
      if (part === parts - 1) q([[1, hi, 1], [1, lo, 1], [1, lo, -1], [1, hi, -1]]);
      if (a.slack || b.slack) q([[0, I, 1], [0, I, -1], [1, I, -1], [1, I, 1]]);
    }
  }
}

// ---------- texture ----------
function paintTexture() {
  const cv = document.createElement("canvas");
  cv.width = cv.height = S;
  const g = cv.getContext("2d");
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  const rgb = (c, a) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;
  const OCHRE = [117, 102, 74], GREY = [62, 61, 57], STEEL = [123, 120, 112], OIL = [27, 24, 20], RUST = [95, 74, 60];

  const clip = (reg, fn, pad = 4) => {
    const [x, y, w, h] = reg.r;
    g.save(); g.beginPath(); g.rect(x - pad, y - pad, w + pad * 2, h + pad * 2); g.clip(); fn(x, y, w, h); g.restore();
  };
  const dab = (x, y, rad, col, a) => {
    const gr = g.createRadialGradient(x, y, 0, x, y, rad);
    gr.addColorStop(0, rgb(col, a)); gr.addColorStop(0.55, rgb(col, a * 0.6)); gr.addColorStop(1, rgb(col, 0));
    g.fillStyle = gr; g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  };
  // base colour with a slow, soft unevenness
  const base = (reg, col, amt = 1) => clip(reg, (x, y, w, h) => {
    g.fillStyle = rgb(col, 1); g.fillRect(x - 4, y - 4, w + 8, h + 8);
    const n = Math.ceil((w * h) / 2600);
    for (let i = 0; i < n; i++) dab(x + rnd() * w, y + rnd() * h, 25 + rnd() * 55, rnd() < 0.5 ? [0, 0, 0] : [255, 244, 220], (0.025 + rnd() * 0.035) * amt);
  });
  base({ r: [0, 0, S, S] }, GREY);
  base(R.left, OCHRE); base(R.right, OCHRE); base(R.top, OCHRE); base(R.end, OCHRE);
  base(R.starter, GREY); base(R.grey, GREY); base(R.clutch, GREY); base(R.capface, STEEL);
  base(R.fin, [78, 75, 69]); base(R.steel, STEEL); base(R.broke, [92, 90, 84], 0.6);
  base(R.bar, STEEL, 0.35); base(R.chain, [88, 80, 71], 0.5);

  // soft-edged painted groove: a dark line with a light lip
  const groove = (path, w = 3) => {
    g.lineCap = "round"; g.lineJoin = "round";
    g.save(); g.translate(0, 2); g.strokeStyle = "rgba(255,240,205,0.16)"; g.lineWidth = w; path(); g.stroke(); g.restore();
    g.strokeStyle = "rgba(20,16,8,0.55)"; g.lineWidth = w; path(); g.stroke();
  };
  const screw = (x, y, r) => {
    dab(x, y, r * 2, [0, 0, 0], 0.35);
    g.fillStyle = "#57554f"; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
    g.strokeStyle = "#23221f"; g.lineWidth = r * 0.42; g.beginPath(); g.moveTo(x - r * 0.6, y - r * 0.3); g.lineTo(x + r * 0.6, y + r * 0.3); g.stroke();
  };
  // body side panels: seams and screws
  for (const reg of [R.left, R.right]) clip(reg, () => {
    const P = (x, y) => planar(reg, x, y);
    const line = (list) => () => { g.beginPath(); list.forEach(([x, y], i) => (i ? g.lineTo(...P(x, y)) : g.moveTo(...P(x, y)))); };
    groove(line([[-0.233, 0.070], [-0.20, 0.062], [-0.17, 0.022], [-0.05, 0.022], [-0.022, 0.066], [0.012, 0.066]]), 4);
    groove(line([[-0.233, 0.152], [-0.19, 0.172], [-0.06, 0.178], [-0.01, 0.168], [0.012, 0.145]]), 4);
    screw(...P(-0.212, 0.135), 7); screw(...P(-0.048, 0.032), 7); screw(...P(-0.205, 0.092), 7);
    if (reg === R.left) {
      // dim bay behind the cylinder fins
      const [a, b] = P(0.004, 0.180), [c, d] = P(-0.046, 0.072);
      g.fillStyle = "rgba(24,20,13,0.78)"; g.beginPath(); g.roundRect(a, b, c - a, d - b, 14); g.fill();
    }
  });
  clip(R.top, () => {
    const P = (x, z) => planar(R.top, x, z);
    groove(() => { g.beginPath(); g.moveTo(...P(-0.232, 0)); g.lineTo(...P(0.012, 0)); }, 3);
    screw(...P(-0.035, -0.045), 7); screw(...P(-0.035, 0.045), 7);
  });
  clip(R.end, (x, y) => {
    for (let i = 0; i < 5; i++) groove(() => { const [a, b] = planar(R.end, -0.035, 0.05 + i * 0.012), [c] = planar(R.end, 0.035, 0); g.beginPath(); g.moveTo(a, b); g.lineTo(c, b); }, 5);
  });

  // oil film round where the bar leaves the body
  const oil = (reg, cu, cv_, ru, rv, strength, count) => clip(reg, (x, y, w, h) => {
    const [px, py] = planar(reg, cu, cv_);
    const sx = w / Math.abs(reg.u[1] - reg.u[0]), sy = h / Math.abs(reg.v[1] - reg.v[0]);
    g.save(); g.translate(px, py); g.scale(ru * sx / 100, rv * sy / 100);
    dab(0, 0, 115, OIL, strength);
    for (let i = 0; i < count; i++) {
      const a = rnd() * Math.PI * 2, d = Math.sqrt(rnd()) * 78;
      dab(Math.cos(a) * d, Math.sin(a) * d, 14 + rnd() * 26, OIL, strength * (0.12 + rnd() * 0.16));
    }
    g.restore();
  });
  oil(R.left, 0.015, 0.075, 0.075, 0.078, 0.85, 90);
  oil(R.right, 0.015, 0.085, 0.085, 0.075, 0.85, 90);
  oil(R.end, -0.035, 0.09, 0.085, 0.075, 0.8, 80);
  oil(R.top, 0.018, 0.0, 0.040, 0.09, 0.5, 40);

  clip(R.capface, (x, y, w, h) => {
    const cx = x + w / 2, cy = y + h / 2;
    groove(() => { g.beginPath(); g.moveTo(cx - 24, cy - 8); g.lineTo(cx + 24, cy + 8); }, 11);
  });
  clip(R.clutch, () => {
    const P = (x, y) => planar(R.clutch, x, y);
    dab(...P(0.02, 0.09), 60, OIL, 0.6);
    screw(...P(-0.006, 0.097), 9); screw(...P(0.022, 0.092), 9); screw(...P(-0.062, 0.128), 6);
  });

  // vent slots and hub on the pull-start cover
  clip(R.starter, (x, y, w, h) => {
    const cx = x + w / 2, cy = y + h / 2, s = w / 2 / 0.076;
    for (let i = 0; i < 9; i++) {
      const a = Math.PI * 0.12 + (i / 8) * Math.PI * 0.76; // slots below the hub
      groove(() => { g.beginPath(); g.moveTo(cx + Math.cos(a) * 0.031 * s, cy + Math.sin(a) * 0.031 * s); g.lineTo(cx + Math.cos(a) * 0.053 * s, cy + Math.sin(a) * 0.053 * s); }, 9);
    }
    groove(() => { g.beginPath(); g.arc(cx, cy, 0.062 * s, 0, 7); }, 4);
    for (const a of [-0.25, Math.PI + 0.25, Math.PI / 2]) screw(cx + Math.cos(a) * 0.053 * s, cy + Math.sin(a) * 0.053 * s - (a > 1 && a < 2 ? -4 : 0), 8);
    // rating plate
    g.fillStyle = "#a39b82"; g.beginPath(); g.roundRect(cx - 74, cy - 82, 148, 68, 10); g.fill();
    g.strokeStyle = "rgba(40,34,22,0.5)"; g.lineWidth = 3; g.stroke();
    g.fillStyle = "#2e2b25"; g.textAlign = "center"; g.textBaseline = "middle";
    g.font = "bold 48px Arial, Helvetica, sans-serif"; g.fillText("52 cc", cx, cy - 46);
  });

  // bar: rail grooves, rivets of the sprocket nose, a slot, oil at the root
  clip(R.bar, () => {
    const P = (u, v) => planar(R.bar, u, v);
    const ln = (a, b, w) => groove(() => { g.beginPath(); g.moveTo(...P(...a)); g.lineTo(...P(...b)); }, w);
    ln([0.03, 0.0235], [0.345, 0.0205], 4); ln([0.03, -0.0235], [0.345, -0.0205], 4);
    ln([0.12, 0.0], [0.19, 0.0], 14);
    for (const [u, v] of [[0.368, 0.0], [0.352, 0.014], [0.352, -0.014], [0.336, 0.0]]) { dab(...P(u, v), 12, [20, 18, 15], 0.75); }
    g.fillStyle = "rgba(40,38,34,0.7)"; g.textAlign = "center"; g.textBaseline = "middle";
    // oil film
    for (let i = 0; i < 260; i++) {
      const u = -0.01 + Math.pow(rnd(), 1.4) * 0.19, v = (rnd() - 0.5) * 0.085;
      dab(...P(u, v), 14 + rnd() * 26, OIL, 0.24 * (1 - Math.max(0, u) / 0.2));
    }
    const [x0] = P(0, 0), [x1] = P(0.205, 0);
    const gr = g.createLinearGradient(x0, 0, x1, 0);
    gr.addColorStop(0, rgb(OIL, 0.95)); gr.addColorStop(0.55, rgb(OIL, 0.86)); gr.addColorStop(0.8, rgb(OIL, 0.45)); gr.addColorStop(1, rgb(OIL, 0));
    g.fillStyle = gr; g.fillRect(0, R.bar.r[1] - 4, x1, R.bar.r[3] + 8);
  });

  // chain: link plates, rivets, a brown rust film
  clip(R.chain, (x, y, w, h) => {
    for (let px = 0; px < w; px += 15.5) {
      dab(px, y + h * 0.68, 5, [18, 16, 14], 0.85);
      groove(() => { g.beginPath(); g.moveTo(px + 7, y + h * 0.45); g.lineTo(px + 8, y + h * 0.92); }, 2);
    }
    for (let i = 0; i < 620; i++) dab(x + rnd() * w, y + rnd() * h, 7 + rnd() * 16, RUST, 0.13 + rnd() * 0.25);
    for (let i = 0; i < 90; i++) dab(x + rnd() * w, y + rnd() * h, 6 + rnd() * 10, [80, 64, 53], 0.18);
  }, 0);

  // fine grain over everything, 1 to 2 px
  const img = g.getImageData(0, 0, S, S), d = img.data, H = S / 2;
  const coarse = new Float32Array(H * H).map(() => rnd() - 0.5);
  for (let y = 0; y < S; y++)
    for (let x = 0; x < S; x++) {
      const i = (y * S + x) * 4, k = 1 + coarse[(y >> 1) * H + (x >> 1)] * 0.075 + (rnd() - 0.5) * 0.045;
      d[i] *= k; d[i + 1] *= k; d[i + 2] *= k;
    }
  g.putImageData(img, 0, 0);

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

export default function make() {
  const map = paintTexture();
  const paint = new THREE.MeshStandardMaterial({ map, roughness: 0.74, metalness: 0.05 });
  const steel = new THREE.MeshStandardMaterial({ map, roughness: 0.66, metalness: 0.35 });
  const group = new THREE.Group();
  group.name = "chainsaw";
  const saw = new THREE.Group();
  const add = (name, bag, mat) => { const m = new THREE.Mesh(bag.geo(), mat); m.name = name; saw.add(m); return m; };

  const grey = swatch(R.grey), fin = swatch(R.fin), st = swatch(R.steel), broke = swatch(R.broke);

  // engine body
  const body = new Bag();
  loft(body, [
    [-0.235, 0.028, 0.160, 0.052, 0.024, 0.014],
    [-0.214, 0.006, 0.180, 0.072, 0.028, 0.012],
    [-0.140, 0.000, 0.187, 0.078, 0.030, 0.014],
    [-0.058, 0.000, 0.194, 0.078, 0.030, 0.014],
    [0.013, 0.030, 0.172, 0.062, 0.026, 0.016],
  ], boxPaint);
  add("body", body, paint);

  const dark = new Bag();
  // air filter cover on top
  loft(dark, [
    [-0.218, 0.168, 0.196, 0.052, 0.018, 0.001],
    [-0.196, 0.173, 0.217, 0.061, 0.022, 0.001],
    [-0.105, 0.176, 0.220, 0.062, 0.022, 0.001],
    [-0.066, 0.180, 0.200, 0.052, 0.014, 0.001],
  ], grey, true);
  // pull-start cover
  lathe(dark, V(-0.12, 0.095, -0.074), V(0, 0, -1), [[0, 0.076], [0.022, 0.072], [0.030, 0.061]], 14, grey,
    (p) => planar(R.starter, p.x, p.y));
  // clutch cover, far side
  slab(dark, [[-0.085, 0.060], [-0.062, 0.044], [0.028, 0.052], [0.048, 0.085], [0.040, 0.138], [0.010, 0.158], [-0.062, 0.152], [-0.086, 0.122]],
    V(0, 0, 0.065), V(1, 0, 0), V(0, 1, 0), 0.050, (p, n) => (n.z > 0.9 ? planar(R.clutch, p.x, p.y) : grey(p, n)), { noBack: true });
  add("covers", dark, paint);

  // cylinder fins
  const fins = new Bag();
  for (let i = 0; i < 4; i++) {
    const y = 0.089 + i * 0.026;
    const x1 = i === 3 ? 0.000 : 0.010;
    slab(fins, [[-0.047, -0.0045], [x1, -0.0045], [x1, 0.0045], [-0.047, 0.0045]],
      V(0, y, -0.079), V(1, 0, 0), V(0, 1, 0), 0.026, fin, { noFront: true, skip: [3] });
  }
  add("fins", fins, steel);

  // muffler at the nose of the body
  const metal = new Bag();
  slab(metal, [[-0.048, 0.064], [0.012, 0.064], [0.012, 0.130], [-0.048, 0.130]],
    V(0.022, 0, 0), V(0, 0, -1), V(0, 1, 0), 0.022, st, { noBack: true });
  add("muffler", metal, steel);

  // guide bar
  const bar = new Bag();
  const outline = [[0, -0.036], [0.368, -0.032]];
  for (let i = 1; i < 6; i++) { const a = -Math.PI / 2 + (i / 6) * Math.PI; outline.push([0.368 + Math.cos(a) * 0.032, Math.sin(a) * 0.032]); }
  outline.push([0.368, 0.032], [0, 0.036]);
  const barUv = (p) => { const d = p.clone().sub(BAR_ROOT); return planar(R.bar, d.dot(BU), d.dot(BV)); };
  slab(bar, outline, BAR_ROOT, BU, BV, 0.006, barUv, { skip: [outline.length - 1] });
  add("guide bar", bar, steel);

  const ch = new Bag();
  chain(ch);
  add("chain", ch, steel);

  // rear loop handle
  const handles = new Bag();
  const rh = [
    [-0.224, 0.166, 0.017, 0.021], [-0.268, 0.173, 0.019, 0.023], [-0.306, 0.174, 0.021, 0.025], // grip swells
    [-0.342, 0.171, 0.016, 0.019], [-0.370, 0.161, 0.015, 0.018], [-0.388, 0.141, 0.014, 0.019], [-0.395, 0.114, 0.013, 0.020], // top bend
    [-0.394, 0.062, 0.012, 0.025], [-0.387, 0.035, 0.013, 0.034], [-0.371, 0.019, 0.014, 0.043], [-0.346, 0.0128, 0.0148, 0.048], // bottom bend
    [-0.285, 0.0128, 0.0148, 0.048], [-0.205, 0.024, 0.016, 0.040],
  ];
  tube(handles, rh.map(([x, y]) => V(x, y, 0)), rh.map((q) => [q[2], q[3]]), V(0, 0, 1), 6, grey, false, Math.PI / 6);
  // wrap-round front handle
  const fh = [
    [-0.075, 0.034, -0.068], [-0.050, 0.046, -0.106], [-0.026, 0.150, -0.110], [-0.015, 0.232, -0.102], [-0.012, 0.257, -0.066],
    [-0.012, 0.259, 0.052], [-0.017, 0.238, 0.094], [-0.036, 0.170, 0.108], [-0.058, 0.130, 0.068],
  ].map((a) => V(...a));
  tube(handles, fh, fh.map(() => [0.012, 0.012]), V(1, 0, 0), 5, grey);
  add("handles", handles, paint);

  // trigger
  const trig = new Bag();
  slab(trig, [[-0.322, 0.156], [-0.313, 0.138], [-0.297, 0.124], [-0.283, 0.126], [-0.293, 0.141], [-0.270, 0.158]],
    V(0, 0, 0), V(1, 0, 0), V(0, 1, 0), 0.012, st, { skip: [5] });
  add("trigger", trig, steel);

  // hand guard, snapped short: a plate leaning forward, its top torn off
  const guard = new Bag();
  const lean = V(0.46, 1, 0).normalize();
  const gp = [[-0.070, -0.012], [0.066, -0.012], [0.068, 0.030], [0.028, 0.038], [-0.008, 0.050], [-0.030, 0.042], [-0.072, 0.052]];
  // u runs along -Z so the front face looks forward
  slab(guard, gp.map(([z, y]) => [-z, y]).reverse(), V(0.010, 0.170, 0), V(0, 0, -1), lean, 0.007, grey,
    { rim: (i) => (i >= 1 && i <= 3 ? broke : null) });
  slab(guard, [[-0.018, 0.150], [0.026, 0.150], [0.052, 0.204], [0.050, 0.219], [0.032, 0.213], [0.014, 0.224], [-0.004, 0.194]],
    V(0, 0, -0.066), V(1, 0, 0), V(0, 1, 0), 0.008, grey, { rim: (i) => (i >= 3 && i <= 4 ? broke : null) });
  add("hand guard", guard, paint);

  // pull-start grip
  const pull = new Bag();
  // the grip sits just off the cover, dark against the ochre, on a stub of cord
  tube(pull, [V(-0.200, 0.122, -0.085), V(-0.192, 0.147, -0.089), V(-0.170, 0.159, -0.085)],
    [[0.0095, 0.0095], [0.0125, 0.0125], [0.0095, 0.0095]], V(0, 0, 1), 5, grey, true);
  tube(pull, [V(-0.190, 0.144, -0.090), V(-0.170, 0.130, -0.094)], [[0.0035, 0.0035], [0.0035, 0.0035]], V(0, 0, 1), 3, fin);
  add("pull handle", pull, paint);

  // filler caps
  const capAt = (name, x, y, z, rad) => {
    const b = new Bag();
    lathe(b, V(x, y, z), V(0, 0, -1), [[0, rad], [0.016, rad * 0.92]], 10, grey, (p) => {
      const [rx, ry, rw, rh] = R.capface.r, k = (rw / 2 - 2) / rad;
      return [rx + rw / 2 - (p.x - x) * k, ry + rh / 2 - (p.y - y) * k];
    });
    add(name, b, paint);
  };
  capAt("fuel cap", -0.213, 0.046, -0.067, 0.019);
  capAt("oil cap", -0.030, 0.043, -0.070, 0.018);

  // turn the pull-start side to the viewer, bar tip a little forward
  saw.rotation.y = Math.PI + THREE.MathUtils.degToRad(15);
  saw.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(saw, true);
  const c = box.getCenter(new THREE.Vector3());
  saw.position.set(-c.x, -box.min.y, -c.z);
  group.add(saw);
  return group;
}
