import * as THREE from "three";
import { toCreasedNormals } from "three/addons/utils/BufferGeometryUtils.js";

// Old hand-held rotary car polisher. Length along X, gear head at +X, resting on pad and heel.
const S = 512;
const R = { // texture areas: x, y, w, h (pixels)
  motor: [4, 4, 280, 240], head: [292, 4, 216, 120], spindle: [292, 132, 216, 32],
  backing: [292, 172, 216, 32], grip: [292, 212, 216, 88], trigger: [292, 308, 104, 24],
  cord: [404, 308, 104, 24], torn: [292, 340, 216, 60], handle: [292, 408, 216, 36],
  padTop: [4, 252, 192, 192], bar: [204, 252, 80, 92], heel: [204, 352, 80, 92],
  padSide: [4, 452, 504, 56],
};
const V = (x, y, z = 0) => new THREE.Vector3(x, y, z);
const at = (r, u, v) => [(r[0] + u * r[2]) / S, 1 - (r[1] + v * r[3]) / S];

function rand(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ---------- geometry ----------
function builder() {
  const pos = [], uv = [];
  return {
    tri(a, b, c, ua, ub, uc) { pos.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z); uv.push(...ua, ...ub, ...uc); },
    geo(crease) {
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
      g.computeVertexNormals();
      return toCreasedNormals(g, THREE.MathUtils.degToRad(crease));
    },
  };
}

// loft of rounded cross-sections along a path. st: [{c, a (half height), b (half width)}]
function sweep(B, st, n, region, o = {}) {
  const p = o.p || 2, m = st.length;
  const T = st.map((s, i) => {
    const d0 = i > 0 ? s.c.clone().sub(st[i - 1].c).normalize() : null;
    const d1 = i < m - 1 ? st[i + 1].c.clone().sub(s.c).normalize() : null;
    if (s.t) return s.t.clone().normalize();
    return (d0 && d1 ? d0.add(d1) : d0 || d1).normalize();
  });
  let N = o.n0 ? o.n0.clone() : V(-T[0].y, T[0].x, 0);
  const rings = [], len = [0];
  for (let i = 0; i < m; i++) {
    N.sub(T[i].clone().multiplyScalar(N.dot(T[i]))).normalize();
    const Bn = T[i].clone().cross(N);
    const ring = [];
    for (let j = 0; j <= n; j++) {
      const f = -Math.PI + (j / n) * Math.PI * 2 + (o.turn || 0);
      const c = Math.cos(f), s = Math.sin(f);
      const cc = Math.sign(c) * Math.abs(c) ** (2 / p), ss = Math.sign(s) * Math.abs(s) ** (2 / p);
      ring.push(st[i].c.clone().addScaledVector(N, cc * st[i].a).addScaledVector(Bn, ss * st[i].b));
    }
    rings.push(ring);
    if (i) len.push(len[i - 1] + st[i].c.distanceTo(st[i - 1].c));
  }
  const U = (i, j) => at(region, len[i] / len[m - 1], j / n);
  for (let i = 0; i < m - 1; i++)
    for (let j = 0; j < n; j++) {
      B.tri(rings[i][j], rings[i + 1][j + 1], rings[i + 1][j], U(i, j), U(i + 1, j + 1), U(i + 1, j));
      B.tri(rings[i][j], rings[i][j + 1], rings[i + 1][j + 1], U(i, j), U(i, j + 1), U(i + 1, j + 1));
    }
  const cap = (i, flip, cu) => {
    const r = rings[i], rr = Math.max(st[i].a, st[i].b);
    const cuv = (j) => {
      const f = -Math.PI + (j / n) * Math.PI * 2;
      return at(cu.r, cu.u + Math.sin(f) * cu.du * (st[i].b / rr), cu.v - Math.cos(f) * cu.dv * (st[i].a / rr));
    };
    for (let j = 1; j < n - 1; j++)
      if (flip) B.tri(r[0], r[j + 1], r[j], cuv(0), cuv(j + 1), cuv(j));
      else B.tri(r[0], r[j], r[j + 1], cuv(0), cuv(j), cuv(j + 1));
  };
  if (o.cap0) cap(0, true, o.cap0);
  if (o.cap1) cap(m - 1, false, o.cap1);
  return len;
}

// pad: an outline (plan view) lofted through rings, with a torn wedge
const PAD = { x: 0.122, R: 0.09 };
function padGeo() {
  const B = builder();
  const D = Math.PI / 180, out = [];
  for (let k = 0; k < 18; k++) {
    const d = 5 + k * 20;
    if (d === 65) { out.push({ d: 55, torn: true, ks: [0.80, 0.67, 0.77, 0.73], ds: [2, -1, 3, 0] }, { d: 70, torn: true, ks: [0.64, 0.61, 0.53, 0.60], ds: [-3, 2, -1, 1] }); continue; }
    out.push({ d });
  }
  const rings = [[0, 0.081], [0.011, 0.09], [0.040, 0.09], [0.052, 0.081]];
  const P = (i, r) => {
    const q = out[i % out.length];
    const rr = q.torn ? 0.09 * q.ks[r] : rings[r][1];
    const d = q.torn ? q.d + q.ds[r] : q.d;
    return V(PAD.x + Math.cos(d * D) * rr, rings[r][0], Math.sin(d * D) * rr);
  };
  const n = out.length;
  for (let i = 0; i < n; i++) {
    const a = out[i], b = out[(i + 1) % n];
    const inNotch = a.torn || b.torn;
    for (let r = 0; r < 3; r++) {
      let U;
      if (inNotch) {
        const seg = a.d === 45 ? 0 : a.d === 55 ? 1 : 2;
        U = (side, rr) => at(R.torn, (seg + side) / 3, 1 - rings[rr][0] / 0.052);
      } else {
        const d1 = b.d < a.d ? b.d + 360 : b.d;
        U = (side, rr) => at(R.padSide, 1 - (side ? d1 : a.d) / 365, 1 - rings[rr][0] / 0.052);
      }
      B.tri(P(i, r), P(i, r + 1), P(i + 1, r + 1), U(0, r), U(0, r + 1), U(1, r + 1));
      B.tri(P(i, r), P(i + 1, r + 1), P(i + 1, r), U(0, r), U(1, r + 1), U(1, r));
    }
  }
  for (const [r, up] of [[3, true], [0, false]]) {
    const pts = out.map((_, i) => P(i, r));
    const faces = THREE.ShapeUtils.triangulateShape(pts.map((v) => new THREE.Vector2(v.x, v.z)), []);
    const U = (v) => at(R.padTop, 0.5 + (v.x - PAD.x) / 0.184, 0.5 + v.z / 0.184);
    for (let [i, j, k] of faces) {
      const ny = pts[j].clone().sub(pts[i]).cross(pts[k].clone().sub(pts[i])).y;
      if (ny > 0 !== up) [j, k] = [k, j];
      B.tri(pts[i], pts[j], pts[k], U(pts[i]), U(pts[j]), U(pts[k]));
    }
  }
  return B.geo(48);
}

// ---------- the parts ----------
const MX0 = -0.100, MX1 = 0.080; // motor shell ends
function parts() {
  const out = [];
  const make = (name, crease, fn) => { const B = builder(); fn(B); out.push([name, B.geo(crease)]); };
  const plain = (r) => ({ r, u: 0.5, v: 0.5, du: 0.06, dv: 0.2 });
  const up = V(0, 1, 0), X = V(1, 0, 0);

  out.push(["pad", padGeo()]);

  make("backing_plate", 45, (B) => {
    const c = V(PAD.x, 0);
    sweep(B, [
      { c: c.clone().setY(0.050), a: 0.071, b: 0.071, t: up },
      { c: c.clone().setY(0.067), a: 0.070, b: 0.070, t: up },
    ], 14, R.backing, { n0: X, cap1: plain(R.backing) });
  });

  make("gear_head", 50, (B) => {
    const c = (y) => V(PAD.x, y);
    sweep(B, [ // spindle neck
      { c: c(0.064), a: 0.033, b: 0.033, t: up },
      { c: c(0.100), a: 0.041, b: 0.041, t: up },
    ], 10, R.spindle, { n0: X });
    sweep(B, [ // cast head, nose turned down
      { c: V(0.070, 0.128), a: 0.045, b: 0.047, t: X },
      { c: V(0.096, 0.126), a: 0.048, b: 0.049, t: X },
      { c: V(0.142, 0.118), a: 0.045, b: 0.045, t: V(1, -0.22) },
      { c: V(0.165, 0.108), a: 0.029, b: 0.030, t: V(1, -0.45) },
    ], 12, R.head, { p: 2.5, cap1: { r: R.spindle, u: 0.3, v: 0.2, du: 0.05, dv: 0.18 } });
  });

  make("body", 55, (B) => {
    sweep(B, [
      { c: V(MX0, 0.136), a: 0.028, b: 0.029, t: X },
      { c: V(-0.082, 0.131), a: 0.040, b: 0.041, t: X },
      { c: V(-0.052, 0.128), a: 0.048, b: 0.049, t: X },
      { c: V(0.052, 0.128), a: 0.042, b: 0.043, t: X },
      { c: V(MX1, 0.128), a: 0.042, b: 0.044, t: X },
    ], 14, R.motor, { p: 2.5, cap0: plain(R.bar) });
    sweep(B, [ // lower bar of the D grip
      { c: V(-0.188, 0.019), a: 0.012, b: 0.018 },
      { c: V(-0.152, 0.022), a: 0.011, b: 0.016 },
      { c: V(-0.092, 0.055), a: 0.012, b: 0.016 },
      { c: V(-0.060, 0.102), a: 0.016, b: 0.022 },
    ], 5, R.bar, { p: 2.6 });
    sweep(B, [ // heel: the end it rests on
      { c: V(-0.188, 0.056), a: 0.021, b: 0.023, t: V(0, -1) },
      { c: V(-0.188, 0.000), a: 0.016, b: 0.023, t: V(0, -1) },
    ], 8, R.heel, { p: 2.6, cap1: plain(R.heel) });
  });

  make("grip", 55, (B) => {
    sweep(B, [
      { c: V(-0.096, 0.138), a: 0.022, b: 0.022 },
      { c: V(-0.128, 0.134), a: 0.020, b: 0.018 },
      { c: V(-0.161, 0.115), a: 0.029, b: 0.022 },
      { c: V(-0.183, 0.083), a: 0.026, b: 0.020 },
      { c: V(-0.189, 0.050), a: 0.020, b: 0.021 },
    ], 8, R.grip, { p: 2.5 });
  });

  make("trigger", 50, (B) => {
    sweep(B, [
      { c: V(-0.130, 0.122), a: 0.014, b: 0.009 },
      { c: V(-0.128, 0.096), a: 0.010, b: 0.008 },
      { c: V(-0.141, 0.072), a: 0.005, b: 0.007 },
    ], 4, R.trigger, { p: 6, turn: Math.PI / 4, cap1: plain(R.trigger) });
  });

  make("front_handle", 65, (B) => {
    // half a bail: elbow at the head, then the top corner, each bent in 3 pieces
    const end = V(0.108, 0.128, -0.042), elbow = V(0.111, 0.131, -0.081), corner = V(0.128, 0.217, -0.081);
    const mid = elbow.clone().lerp(corner, 0.5), top = V(corner.x, corner.y, -0.040);
    const bend = (a, c, b, t) => a.clone().multiplyScalar((1 - t) ** 2).addScaledVector(c, 2 * t * (1 - t)).addScaledVector(b, t * t);
    const half = [0, 1, 2, 3].map((k) => bend(end, elbow, mid, k / 3))
      .concat([1, 2, 3].map((k) => bend(mid, corner, top, k / 3)));
    const r = [0.015, 0.0130, 0.0122, 0.012, 0.0125, 0.0135, 0.0145];
    const st = half.map((c, i) => ({ c, a: r[i], b: r[i] }));
    st.push(...half.map((c, i) => ({ c: V(c.x, c.y, -c.z), a: r[i], b: r[i] })).reverse());
    sweep(B, st, 5, R.handle, { n0: X });
  });

  make("cord", 68, (B) => {
    const path = [
      [-0.198, 0.042, 0], [-0.216, 0.037, 0.001], [-0.229, 0.020, 0.008],
      [-0.235, 0.0065, 0.024], [-0.229, 0.0062, 0.047],
    ];
    const r = [0.011, 0.008, 0.0065, 0.0065, 0.0065];
    sweep(B, path.map((q, i) => ({ c: V(...q), a: r[i], b: r[i] })), 4, R.cord,
      { n0: V(0, 1, 0), cap1: { r: R.cord, u: 0.93, v: 0.5, du: 0.05, dv: 0.22 } });
  });
  return out;
}

// ---------- paint ----------
function texture() {
  const cv = document.createElement("canvas");
  cv.width = cv.height = S;
  const g = cv.getContext("2d");
  const rnd = rand(77);

  const lat = Array.from({ length: 64 * 64 }, rand(5));
  const noise = (x, y) => {
    const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi;
    const L = (i, j) => lat[(i & 63) + (j & 63) * 64];
    const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
    return (L(xi, yi) * (1 - sx) + L(xi + 1, yi) * sx) * (1 - sy) + (L(xi, yi + 1) * (1 - sx) + L(xi + 1, yi + 1) * sx) * sy;
  };
  const base = (r, col, soft = 0.11, bleed = 4) => {
    const x = r[0] - bleed, y = r[1] - bleed, w = r[2] + bleed * 2, h = r[3] + bleed * 2;
    const x0 = Math.max(0, x), y0 = Math.max(0, y), x1 = Math.min(S, x + w), y1 = Math.min(S, y + h);
    const img = g.createImageData(x1 - x0, y1 - y0);
    for (let j = 0; j < y1 - y0; j++)
      for (let i = 0; i < x1 - x0; i++) {
        const k = 1 + (rnd() - 0.5) * 0.075 + (noise((i + x0) / 26, (j + y0) / 26) - 0.5) * soft;
        const o = (j * (x1 - x0) + i) * 4;
        for (let c = 0; c < 3; c++) img.data[o + c] = col[c] * k;
        img.data[o + 3] = 255;
      }
    g.putImageData(img, x0, y0);
  };
  const clip = (r, fn) => { g.save(); g.beginPath(); g.rect(r[0] - 3, r[1] - 3, r[2] + 6, r[3] + 6); g.clip(); fn(); g.restore(); };
  const dab = (x, y, rx, ry, col, a) => {
    g.save(); g.translate(x, y); g.scale(rx, ry);
    const gr = g.createRadialGradient(0, 0, 0, 0, 0, 1);
    gr.addColorStop(0, `rgba(${col},${a})`); gr.addColorStop(1, `rgba(${col},0)`);
    g.fillStyle = gr; g.beginPath(); g.arc(0, 0, 1, 0, 7); g.fill(); g.restore();
  };
  // cloud of faint dabs, gathered round (x, y)
  const cloud = (x, y, sx, sy, n, size, col, a) => {
    for (let i = 0; i < n; i++) {
      const dx = (rnd() + rnd() + rnd() - 1.5) * sx, dy = (rnd() + rnd() + rnd() - 1.5) * sy;
      const s = size * (0.4 + rnd());
      dab(x + dx, y + dy, s, s * (0.6 + rnd() * 0.6), col, a * (0.5 + rnd()));
    }
  };
  const line = (pts, col, w) => {
    g.strokeStyle = col; g.lineWidth = w; g.lineCap = "round";
    g.beginPath(); pts.forEach((p, i) => (i ? g.lineTo(...p) : g.moveTo(...p))); g.stroke();
  };
  // hairline that thins to nothing
  const crack = (pts, w) => {
    const fine = [];
    for (let i = 0; i < pts.length - 1; i++)
      for (let k = 0; k < 5; k++) {
        const t = k / 5;
        fine.push([pts[i][0] + (pts[i + 1][0] - pts[i][0]) * t + (rnd() - 0.5) * 2.2,
                   pts[i][1] + (pts[i + 1][1] - pts[i][1]) * t + (rnd() - 0.5) * 2.2]);
      }
    for (let i = 0; i < fine.length - 1; i++) {
      const k = 1 - i / fine.length;
      line([[fine[i][0], fine[i][1] + 1.6], [fine[i + 1][0], fine[i + 1][1] + 1.6]], `rgba(142,102,92,${0.55 * k})`, w * k * 0.8);
      line([fine[i], fine[i + 1]], `rgba(24,12,10,${0.95 * Math.min(1, k * 1.8)})`, Math.max(0.6, w * k));
    }
  };
  const screw = (x, y, rx, ry) => {
    const ell = (dx, dy, a, b, c) => { g.fillStyle = c; g.beginPath(); g.ellipse(x + dx, y + dy, a, b, 0, 0, 7); g.fill(); };
    ell(0, 1, rx * 1.35, ry * 1.35, "rgba(35,32,28,0.6)");
    ell(0, -0.5, rx, ry, "#8a8880");
    ell(0, 0.4, rx * 0.8, ry * 0.8, "#5f5d57");
    line([[x - rx * 0.6, y + ry * 0.4], [x + rx * 0.6, y - ry * 0.4]], "#2e2c29", 1.6);
  };

  const red = [106, 55, 49], alu = [117, 115, 109], dark = [59, 59, 58], foam = [125, 116, 99];
  g.fillStyle = `rgb(${dark})`; g.fillRect(0, 0, S, S);
  base(R.motor, red); base(R.head, alu); base(R.spindle, [114, 112, 107]); base(R.backing, [55, 54, 52]);
  base(R.grip, dark); base(R.trigger, [112, 109, 100]); base(R.cord, [47, 46, 44]);
  base(R.torn, [128, 119, 100], 0.04); base(R.handle, dark); base(R.padTop, foam, 0.04); base(R.bar, red);
  base(R.heel, red); base(R.padSide, foam, 0.04);

  // ----- motor shell: seam, vents, plate, speed dial, crack -----
  const M = R.motor, su = M[2] / (MX1 - MX0), sv = M[3] / 0.30;
  const mx = (x) => M[0] + (x - MX0) * su;
  const my = (deg) => M[1] + ((deg + 180) / 360) * M[3]; // 0 = top, 90 = front
  clip(M, () => {
    const groove = (pts) => {
      line(pts.map((p) => [p[0] + 1.5, p[1] + 1.5]), "rgba(148,106,96,0.5)", 1.6);
      line(pts, "rgba(32,16,14,0.75)", 1.8);
    };
    groove([[mx(MX0), my(0)], [mx(MX1), my(0)]]);
    groove([[mx(-0.072), my(-180)], [mx(-0.072), my(180)]]); // rear shell joint
    groove([[mx(0.052), my(-180)], [mx(0.052), my(180)]]);
    for (const side of [1, -1])
      for (let i = 0; i < 5; i++) {
        const x = mx(-0.061 + i * 0.0105);
        const a = my(side * 62), b = my(side * 118);
        line([[x + 2.5, a + 1], [x - 2.5, b + 1]], "rgba(148,106,96,0.6)", 8);
        line([[x + 1.5, a], [x - 3.5, b]], "#1c100e", 6);
      }
    // rating plate, true proportions
    const pw = 0.056, ph = 0.031;
    g.save(); g.translate(mx(0.018), my(88)); g.scale(su / 1000, sv / 1000);
    const W = pw * 1000, H = ph * 1000;
    g.fillStyle = "rgba(40,20,18,0.6)"; g.fillRect(-W / 2 - 1, -H / 2 - 1, W + 2, H + 2.6);
    g.fillStyle = "#9b978a"; g.fillRect(-W / 2, -H / 2, W, H);
    g.fillStyle = "#2b2926"; g.textAlign = "center"; g.textBaseline = "middle";
    g.font = "bold 10px Arial, sans-serif"; g.fillText("POLISHER", 0, -8.5, W - 4);
    g.fillRect(-W / 2 + 3, -2.6, W - 6, 1);
    g.font = "bold 7.5px Arial, sans-serif"; g.fillText("1200 W  180 mm", 0, 3, W - 4);
    g.fillText("600-3000 /min", 0, 11, W - 4);
    g.restore();
    cloud(mx(0.018), my(92), 24, 14, 18, 8, "92,66,54", 0.07);
    // grime where the hand reaches the rear shell
    cloud(mx(-0.094), my(0), 22, 90, 280, 10, "34,25,18", 0.17);
    cloud(mx(-0.094), my(75), 22, 44, 130, 9, "30,22,16", 0.18);
    // cracked rear shell: from the back edge and the joint, thinning away
    crack([[mx(-0.100), my(40)], [mx(-0.084), my(54)], [mx(-0.072), my(46)], [mx(-0.054), my(48)], [mx(-0.036), my(34)], [mx(-0.010), my(32)]], 5.5);
    crack([[mx(-0.072), my(46)], [mx(-0.066), my(68)], [mx(-0.073), my(92)], [mx(-0.064), my(120)]], 3.8);
    crack([[mx(-0.100), my(105)], [mx(-0.085), my(94)], [mx(-0.078), my(74)]], 4);
    crack([[mx(-0.100), my(-45)], [mx(-0.076), my(-28)], [mx(-0.052), my(-34)], [mx(-0.040), my(-22)]], 4.2);
  });

  // ----- gear head: handle bosses, screws, lock button -----
  const H = R.head;
  const hx = (x) => H[0] + ((x - 0.070) / 0.095) * H[2];
  const hy = (deg) => H[1] + ((deg + 180) / 360) * H[3];
  clip(H, () => {
    line([[hx(0.0835), H[1]], [hx(0.0835), H[1] + H[3]]], "rgba(40,38,34,0.6)", 2);
    line([[hx(0.085), H[1]], [hx(0.085), H[1] + H[3]]], "rgba(180,178,170,0.5)", 1.5);
    line([[hx(0.145), H[1]], [hx(0.145), H[1] + H[3]]], "rgba(45,42,38,0.35)", 2);
    const kx = H[2] / 0.095, ky = H[3] / 0.31;
    for (const s of [1, -1]) {
      g.fillStyle = "rgba(48,45,40,0.45)"; g.beginPath();
      g.ellipse(hx(0.109), hy(s * 90) + 1, 0.019 * kx, 0.019 * ky, 0, 0, 7); g.fill();
      for (const x of [0.093, 0.139]) for (const d of [55, 127]) screw(hx(x), hy(s * d), 0.0042 * kx, 0.0042 * ky);
    }
    screw(hx(0.096), hy(0), 0.008 * kx, 0.008 * ky);
  });
  const sp = R.spindle;
  line([[sp[0], sp[1] + sp[3] * 0.5], [sp[0] + sp[2], sp[1] + sp[3] * 0.5]], "rgba(48,45,40,0.5)", 1.5);

  // ----- grips: moulded ribs and grime -----
  const G = R.grip;
  clip(G, () => {
    for (const [u0, u1] of [[-0.02, 0.13], [0.9, 1.02]]) {
      const x0 = G[0] + G[2] * u0, x1 = G[0] + G[2] * u1;
      g.fillStyle = `rgb(${red})`; g.fillRect(x0, G[1] - 3, x1 - x0, G[3] + 6);
      const e = u0 < 0.5 ? x1 : x0;
      line([[e, G[1] - 3], [e, G[1] + G[3] + 3]], "rgba(28,16,14,0.8)", 2.5);
    }
    // finger hollows underneath (middle of the strip) and a stippled panel on each side
    for (let i = 0; i < 4; i++) {
      const x = G[0] + G[2] * (0.2 + i * 0.13);
      line([[x + 3, G[1] + G[3] * 0.4], [x + 3, G[1] + G[3] * 0.6]], "rgba(122,121,116,0.45)", 3);
      line([[x, G[1] + G[3] * 0.4], [x, G[1] + G[3] * 0.6]], "rgba(16,15,14,0.7)", 3.5);
    }
    for (const v of [0.24, 0.76])
      for (let i = 0; i < 220; i++) {
        const x = G[0] + G[2] * (0.2 + rnd() * 0.5), y = G[1] + G[3] * (v + (rnd() - 0.5) * 0.17);
        dab(x, y, 1.6, 1.6, rnd() < 0.5 ? "14,13,12" : "112,110,104", 0.45);
      }
    for (const v of [0.02, 0.98]) line([[G[0], G[1] + G[3] * v], [G[0] + G[2], G[1] + G[3] * v]], "rgba(18,17,16,0.6)", 2);
    // shiny-dirty film from hands
    cloud(G[0] + G[2] * 0.3, G[1] + G[3] * 0.5, 60, 60, 160, 10, "88,70,48", 0.09);
    cloud(G[0] + G[2] * 0.06, G[1] + G[3] * 0.5, 14, 70, 110, 9, "16,13,9", 0.16);
    cloud(G[0] + G[2] * 0.92, G[1] + G[3] * 0.5, 22, 70, 100, 9, "20,15,10", 0.13);
  });
  clip(R.handle, () => {
    const h = R.handle;
    cloud(h[0] + h[2] * 0.5, h[1] + h[3] / 2, 55, 30, 90, 8, "88,70,48", 0.09);
  });
  clip(R.bar, () => cloud(R.bar[0] + 8, R.bar[1] + 46, 18, 50, 70, 8, "30,22,16", 0.13));
  clip(R.heel, () => {
    const h = R.heel;
    cloud(h[0] + 40, h[1] + 4, 45, 14, 90, 8, "30,22,16", 0.14);
    crack([[h[0] + 76, h[1] + 70], [h[0] + 52, h[1] + 62], [h[0] + 36, h[1] + 66], [h[0] + 16, h[1] + 58]], 2.6);
  });
  clip(R.bar, () => crack([[R.bar[0] + 2, R.bar[1] + 66], [R.bar[0] + 20, R.bar[1] + 72], [R.bar[0] + 40, R.bar[1] + 68]], 2.4));

  // ----- foam pad: plain foam with fine even pores; one thin haze of dried polish low down -----
  const pores = (r, step) => {
    for (let y = r[1] - 2; y < r[1] + r[3] + 2; y += step)
      for (let x = r[0] - 2; x < r[0] + r[2] + 2; x += step) {
        const px = x + (rnd() - 0.5) * step, py = y + (rnd() - 0.5) * step, s = 1.1 + rnd() * 0.8;
        dab(px, py + 1, s, s, "158,148,128", 0.4);
        dab(px, py - 0.3, s, s, "68,60,46", 0.55);
      }
  };
  const P = R.padSide;
  clip(P, () => {
    pores(P, 4.6);
    for (let x = P[0] - 3; x < P[0] + P[2] + 3; x += 2) {
      const k = noise(x / 30, 3.3), top = P[1] + 25 - k * 5;
      const gr = g.createLinearGradient(0, top, 0, P[1] + 43);
      gr.addColorStop(0, "rgba(184,182,173,0)"); gr.addColorStop(1, `rgba(180,178,169,${0.64 + k * 0.16})`);
      g.fillStyle = gr; g.fillRect(x, top, 2, P[1] + P[3] + 4 - top);
    }
  });
  clip(R.padTop, () => pores(R.padTop, 5.2));
  // torn faces: the same foam, a little dim toward the middle
  const t = R.torn;
  clip(t, () => {
    pores(t, 5);
    for (const x of [t[0] + t[2] / 3, t[0] + (t[2] * 2) / 3]) dab(x, t[1] + t[3] / 2, 40, 64, "60,52,38", 0.28);
  });

  // cut end of the cord
  const c = R.cord, cx = c[0] + c[2] * 0.93, cy = c[1] + c[3] / 2;
  for (const [dx, dy] of [[-2, -1.5], [2.2, -0.5], [0, 2.4]]) dab(cx + dx, cy + dy, 2.6, 2.6, "160,112,70", 1);

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export default function make() {
  const mat = new THREE.MeshStandardMaterial({ map: texture(), roughness: 0.74, metalness: 0.1 });
  const inner = new THREE.Group();
  for (const [name, geo] of parts()) {
    const mesh = new THREE.Mesh(geo, mat);
    mesh.name = name;
    inner.add(mesh);
  }
  inner.rotation.y = -THREE.MathUtils.degToRad(15);
  const box = new THREE.Box3().setFromObject(inner, true);
  inner.position.set(-(box.min.x + box.max.x) / 2, -box.min.y, -(box.min.z + box.max.z) / 2);
  const root = new THREE.Group();
  root.name = "buffer";
  root.add(inner);
  return root;
}
