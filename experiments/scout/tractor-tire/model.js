import * as THREE from "three";

// Rear tractor tire, 18.4-38, lying flat. 1.75 m across, 0.47 m tall, hole 0.965 m.
// One mesh, one 2048 atlas (colour + a normal map made from a height canvas).

const TAU = Math.PI * 2;
const N = 24;               // sides round the ring
const YC = 0.235;           // height of the ring's middle above the ground
const W = 2048;             // atlas size
const S = 609.5;            // sidewall disc: px per metre
const CA = 520;             // crown strip: px per metre of profile
const LEAN = 0.83;          // radius the lugs lean about
const NL = 22;              // lugs per side
const PITCH = TAU / NL;
const STAG = 0.05;          // lower set sits a little behind the upper set
const LUG_LEN = 0.255;

// profile of the ring: [radius, height from the middle]
const A = [0.4825, 0.185], B = [0.545, 0.215], C = [0.70, 0.235], G = [0.752, 0.224], D = [0.795, 0.195];
const E = [0.826, 0.105], F = [0.835, 0];
const Eb = [0.826, -0.105], Cb = [0.70, -0.235], Ab = [0.4825, -0.185];

const CD_TH = (30 * Math.PI) / 180;    // crushed crown, front right
const SP_TH = (120 * Math.PI) / 180;   // split sidewall, front left

let rnd = Math.random;
function seeded(a) {
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rr = (a, b) => a + (b - a) * rnd();
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const dist2 = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]);
const angd = (a, b) => { const d = a - b; return Math.atan2(Math.sin(d), Math.cos(d)); };
const rgba = (r, g, b, a = 1) => `rgba(${r | 0},${g | 0},${b | 0},${a})`;

// ---------- shape ----------

function deform(x, y, z) {
  const R = Math.hypot(x, z), th = Math.atan2(z, x);
  let nR = R;
  nR *= 1 + 0.008 * Math.cos(2 * th - 0.6) * smooth(0.52, 0.8, R);       // gone slightly out of round
  const g1 = Math.exp(-Math.pow(angd(th, CD_TH) / 0.42, 2));             // crown crushed in
  nR -= 0.07 * g1 * smooth(0.72, 0.83, R);
  const g2 = Math.exp(-Math.pow(angd(th, SP_TH) / 0.30, 2));             // sidewall sunk at the split
  const b2 = Math.exp(-Math.pow((R - 0.70) / 0.075, 2));
  y -= 0.065 * g2 * b2 * smooth(0.02, 0.16, y);
  return [nR * Math.cos(th), y, nR * Math.sin(th)];
}

function makePath(pts, flip) {
  const segs = [], cum = [0];
  for (let i = 0; i < pts.length - 1; i++) {
    const dR = pts[i + 1][0] - pts[i][0], dh = pts[i + 1][1] - pts[i][1];
    const L = Math.hypot(dR, dh);
    let nR = -dh / L, nh = dR / L;
    if (flip) { nR = -nR; nh = -nh; }
    segs.push({ L, nR, nh });
    cum.push(cum[i] + L);
  }
  const vn = pts.map((p, i) => {
    const a = segs[Math.max(0, i - 1)], b = segs[Math.min(segs.length - 1, i)];
    const r = a.nR + b.nR, h = a.nh + b.nh, l = Math.hypot(r, h);
    return [r / l, h / l];
  });
  return {
    cum, len: cum[cum.length - 1],
    at(s) {
      s = Math.min(s, this.len - 1e-6);
      let i = 0; while (cum[i + 1] < s) i++;
      const t = (s - cum[i]) / segs[i].L;
      const R = pts[i][0] + (pts[i + 1][0] - pts[i][0]) * t;
      const h = pts[i][1] + (pts[i + 1][1] - pts[i][1]) * t;
      let nR = vn[i][0] + (vn[i + 1][0] - vn[i][0]) * t, nh = vn[i][1] + (vn[i + 1][1] - vn[i][1]) * t;
      const l = Math.hypot(nR, nh);
      return [R, h, nR / l, nh / l];
    },
  };
}
const pathTop = makePath([F, E, D, G, C], true);
const pathBot = makePath([F, Eb, Cb], false);
const ARC_F = dist2(D, E) + dist2(E, F);   // crown strip: arc length from D down to the crown's middle

class Acc {
  constructor() { this.p = []; this.n = []; this.uv = []; this.i = []; this.key = []; this.cnt = 0; }
  v(x, y, z, u, v, key = "", nx = 0, ny = 0, nz = 0) {
    this.p.push(x, y, z); this.n.push(nx, ny, nz); this.uv.push(u, v); this.key.push(key);
    return this.cnt++;
  }
  tri(a, b, c) { this.i.push(a, b, c); }
}

function bodyStrip(acc, P, Q, uvf, group, hint2) {
  const base = acc.cnt;
  for (let i = 0; i <= N; i++) {
    const th = (i / N) * TAU;
    [P, Q].forEach((pt, k) => {
      const [x, y, z] = deform(pt[0] * Math.cos(th), pt[1], pt[0] * Math.sin(th));
      const [u, v] = uvf(pt, th);
      acc.v(x, y + YC, z, u, v, group);
    });
  }
  // winding from the first quad
  const p = acc.p, a = base, c = base + 2, b = base + 1;
  const ax = p[3 * c] - p[3 * a], ay = p[3 * c + 1] - p[3 * a + 1], az = p[3 * c + 2] - p[3 * a + 2];
  const bx = p[3 * b] - p[3 * a], by = p[3 * b + 1] - p[3 * a + 1], bz = p[3 * b + 2] - p[3 * a + 2];
  const nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx;
  const hx = hint2[0], hy = hint2[1];  // radial, vertical
  const dot = nx * hx + ny * hy + nz * 0; // x-z plane handled below
  const th0 = 0;
  const hint3 = [hx * Math.cos(th0), hy, hx * Math.sin(th0)];
  const sgn = nx * hint3[0] + ny * hint3[1] + nz * hint3[2] >= 0 ? 1 : -1;
  void dot;
  for (let i = 0; i < N; i++) {
    const a0 = base + 2 * i, b0 = a0 + 1, a1 = a0 + 2, b1 = a0 + 3;
    if (sgn > 0) { acc.tri(a0, a1, b0); acc.tri(a1, b1, b0); }
    else { acc.tri(a0, b0, a1); acc.tri(a1, b0, b1); }
  }
}

function bodyNormals(acc) {
  const n = new Float32Array(acc.cnt * 3), p = acc.p;
  for (let t = 0; t < acc.i.length; t += 3) {
    const a = acc.i[t], b = acc.i[t + 1], c = acc.i[t + 2];
    const ux = p[3 * b] - p[3 * a], uy = p[3 * b + 1] - p[3 * a + 1], uz = p[3 * b + 2] - p[3 * a + 2];
    const vx = p[3 * c] - p[3 * a], vy = p[3 * c + 1] - p[3 * a + 1], vz = p[3 * c + 2] - p[3 * a + 2];
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    for (const k of [a, b, c]) { n[3 * k] += nx; n[3 * k + 1] += ny; n[3 * k + 2] += nz; }
  }
  const sums = new Map();
  for (let k = 0; k < acc.cnt; k++) {
    const key = acc.key[k] + "|" + Math.round(p[3 * k] * 1e4) + "," + Math.round(p[3 * k + 1] * 1e4) + "," + Math.round(p[3 * k + 2] * 1e4);
    let s = sums.get(key); if (!s) { s = [0, 0, 0]; sums.set(key, s); }
    s[0] += n[3 * k]; s[1] += n[3 * k + 1]; s[2] += n[3 * k + 2];
    acc.key[k] = key;
  }
  for (let k = 0; k < acc.cnt; k++) {
    const s = sums.get(acc.key[k]), l = Math.hypot(s[0], s[1], s[2]) || 1;
    acc.n[3 * k] = s[0] / l; acc.n[3 * k + 1] = s[1] / l; acc.n[3 * k + 2] = s[2] / l;
  }
}

// a strip of quads between two edges of points; smooth normals along the strip
function lugStrip(acc, Aa, Bb, uvA, uvB, hints) {
  const m = Aa.length, fn = [];
  for (let j = 0; j < m - 1; j++) {
    const u = new THREE.Vector3().subVectors(Aa[j + 1], Aa[j]);
    const v = new THREE.Vector3().subVectors(Bb[j], Aa[j]);
    fn.push(new THREE.Vector3().crossVectors(u, v).normalize());
  }
  const sgn = fn[0].dot(hints[0]) >= 0 ? 1 : -1;
  const base = acc.cnt;
  for (let j = 0; j < m; j++) {
    const nrm = new THREE.Vector3();
    if (j > 0) nrm.add(fn[j - 1]);
    if (j < m - 1) nrm.add(fn[j]);
    nrm.normalize().multiplyScalar(sgn);
    acc.v(Aa[j].x, Aa[j].y, Aa[j].z, uvA[j][0], uvA[j][1], "lug", nrm.x, nrm.y, nrm.z);
    acc.v(Bb[j].x, Bb[j].y, Bb[j].z, uvB[j][0], uvB[j][1], "lug", nrm.x, nrm.y, nrm.z);
  }
  for (let j = 0; j < m - 1; j++) {
    const a0 = base + 2 * j, b0 = a0 + 1, a1 = a0 + 2, b1 = a0 + 3;
    if (sgn > 0) { acc.tri(a0, a1, b0); acc.tri(a1, b1, b0); }
    else { acc.tri(a0, b0, a1); acc.tri(a1, b0, b1); }
  }
}

function addLug(acc, sg, th0, variant, hs, ws) {
  const path = sg > 0 ? pathTop : pathBot;
  const sList = sg > 0 ? [0.02, path.cum[1], path.cum[2], LUG_LEN] : [0.02, path.cum[1], LUG_LEN];
  const hts = sg > 0 ? [0.034, 0.040, 0.034, 0.004] : [0.034, 0.040, 0.004];
  const wts = sg > 0 ? [0.044, 0.050, 0.046, 0.030] : [0.044, 0.050, 0.030];
  const m = sList.length;
  const P0 = [], N3 = [];
  for (let j = 0; j < m; j++) {
    const [R, h, nR, nh] = path.at(sList[j]);
    const th = th0 - sList[j] / LEAN;
    P0.push(new THREE.Vector3(R * Math.cos(th), h, R * Math.sin(th)));
    N3.push(new THREE.Vector3(nR * Math.cos(th), nh, nR * Math.sin(th)));
  }
  const baseL = [], baseR = [], topL = [], topR = [], T = [], X = [];
  for (let j = 0; j < m; j++) {
    const t = new THREE.Vector3().subVectors(P0[Math.min(m - 1, j + 1)], P0[Math.max(0, j - 1)]).normalize();
    const ac = new THREE.Vector3().crossVectors(N3[j], t).normalize();
    T.push(t); X.push(ac);
    const wt = wts[j] * ws, wb = wt + 0.042 * ws, ht = hts[j] * hs;
    const mk = (n, a, c) => P0[j].clone().addScaledVector(N3[j], n).addScaledVector(ac, a * c);
    baseL.push(mk(-0.014, -wb / 2, 1)); baseR.push(mk(-0.014, wb / 2, 1));
    topL.push(mk(ht, -wt / 2, 1)); topR.push(mk(ht, wt / 2, 1));
  }
  const fix = (arr) => arr.map((v) => {
    const [x, y, z] = deform(v.x, v.y, v.z);
    return new THREE.Vector3(x, y + YC, z);
  });
  const bL = fix(baseL), bR = fix(baseR), tL = fix(topL), tR = fix(topR);
  const row0 = 1280 + 96 * variant;
  const U = sList.map((s) => (2 + (s / LUG_LEN) * 1020) / W);
  const V = (py) => 1 - (row0 + py) / W;
  const mkuv = (py) => U.map((u) => [u, V(py)]);
  const minus = (arr) => arr.map((v) => v.clone().negate());
  const s0 = acc.cnt;
  lugStrip(acc, bL, tL, mkuv(1), mkuv(24), minus(X));          // left side
  const s1 = acc.cnt;
  lugStrip(acc, tL, tR, mkuv(24), mkuv(72), N3);               // top
  const s2 = acc.cnt;
  lugStrip(acc, tR, bR, mkuv(72), mkuv(95), X);                // right side
  // worn round: the top edges share a blended normal, so the lug shades as rounded
  const blend = (ia, ib) => {
    const n = acc.n;
    const x = n[3 * ia] + n[3 * ib], y = n[3 * ia + 1] + n[3 * ib + 1], z = n[3 * ia + 2] + n[3 * ib + 2];
    const l = Math.hypot(x, y, z) || 1;
    for (const k of [ia, ib]) { n[3 * k] = x / l; n[3 * k + 1] = y / l; n[3 * k + 2] = z / l; }
  };
  for (let j = 0; j < m; j++) {
    blend(s0 + 2 * j + 1, s1 + 2 * j);          // left top edge
    blend(s1 + 2 * j + 1, s2 + 2 * j);          // right top edge
  }
  // blunt end at the crown
  const capN = T[0].clone().negate();
  const base = acc.cnt;
  [bL[0], tL[0], tR[0], bR[0]].forEach((v, k) =>
    acc.v(v.x, v.y, v.z, U[0], V([1, 24, 72, 95][k]), "lug", capN.x, capN.y, capN.z));
  const u = new THREE.Vector3().subVectors(tL[0], bL[0]), w = new THREE.Vector3().subVectors(bR[0], bL[0]);
  const cn = new THREE.Vector3().crossVectors(u, w);
  if (cn.dot(capN) >= 0) { acc.tri(base, base + 1, base + 3); acc.tri(base + 1, base + 2, base + 3); }
  else { acc.tri(base, base + 3, base + 1); acc.tri(base + 1, base + 3, base + 2); }
}

// ---------- paint ----------

export default function make() {
  rnd = seeded(20261211);
  const mkc = () => { const cv = document.createElement("canvas"); cv.width = cv.height = W; return cv; };
  const cvC = mkc(), cvH = mkc();
  const c = cvC.getContext("2d"), g = cvH.getContext("2d");

  function region(x, y, w, h) {
    for (const k of [c, g]) { k.save(); k.beginPath(); k.rect(x, y, w, h); k.clip(); }
    return () => { c.restore(); g.restore(); };
  }
  function soft(ctx, x, y, r, rgb, a, sx = 1) {
    const gr = ctx.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, rgba(rgb[0], rgb[1], rgb[2], a));
    gr.addColorStop(1, rgba(rgb[0], rgb[1], rgb[2], 0));
    ctx.fillStyle = gr;
    if (sx !== 1) {
      ctx.save(); ctx.translate(x, y); ctx.scale(sx, 1); ctx.translate(-x, -y);
      ctx.fillRect(x - r, y - r, 2 * r, 2 * r); ctx.restore();
    } else ctx.fillRect(x - r, y - r, 2 * r, 2 * r);
  }
  const gray = (v, a) => rgba(v, v, v, a);
  function hsoft(x, y, r, v, a, sx = 1) { soft(g, x, y, r, [v, v, v], a, sx); }
  function path(ctx, pts) { ctx.beginPath(); pts.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]))); }
  function stroke(pts, cc, lw, gv, ga, glw) {
    if (cc) { path(c, pts); c.strokeStyle = cc; c.lineWidth = lw; c.lineCap = "round"; c.lineJoin = "round"; c.stroke(); }
    if (gv != null) { path(g, pts); g.strokeStyle = gray(gv, ga); g.lineWidth = glw || lw; g.lineCap = "round"; g.lineJoin = "round"; g.stroke(); }
  }

  const GL = ["rgba(86,81,74,0.35)", "rgba(70,66,60,0.4)", "rgba(104,97,86,0.25)", "rgba(58,55,50,0.45)"];
  const GD = ["rgba(8,8,7,0.45)", "rgba(14,13,12,0.4)", "rgba(20,19,17,0.4)"];

  // charcoal rubber with blotches of chalky bloom and fine grain
  function rubber(x0, y0, w, h, o = {}) {
    const { chalk = 1, sx = 1, wrap = false } = o;
    const done = region(x0, y0, w, h);
    const gr = c.createLinearGradient(x0, y0, x0 + w * 0.3, y0 + h);
    gr.addColorStop(0, "rgb(40,38,35)"); gr.addColorStop(1, "rgb(34,32,30)");
    c.fillStyle = gr; c.fillRect(x0, y0, w, h);
    const nb = Math.round((w * h) / 4500);
    for (let k = 0; k < nb; k++) {
      const x = x0 + rnd() * w, y = y0 + rnd() * h, r = (14 + rnd() * 100) * (sx > 1 ? 0.5 : 1), t = rnd();
      const draw = (xx) => {
        if (t < 0.35) soft(c, xx, y, r, [104, 96, 84], rr(0.05, 0.14) * chalk, sx);
        else if (t < 0.75) soft(c, xx, y, r, [10, 10, 9], rr(0.12, 0.3), sx);
        else soft(c, xx, y, r, [86, 70, 52], rr(0.03, 0.09), sx);
      };
      draw(x);
      if (wrap) { if (x < 120) draw(x + W); if (x > W - 120) draw(x - W); }
    }
    const ng = Math.round((w * h) / 34);
    for (let k = 0; k < ng; k++) {
      const x = x0 + rnd() * w, y = y0 + rnd() * h, sz = 1 + ((rnd() * 3.4) | 0);
      c.fillStyle = rnd() < 0.5 ? GL[(rnd() * GL.length) | 0] : GD[(rnd() * GD.length) | 0];
      c.fillRect(x, y, sz * sx, sz);
      if (k % 2 === 0) { g.fillStyle = rnd() < 0.5 ? "rgba(255,255,255,0.10)" : "rgba(0,0,0,0.12)"; g.fillRect(x, y, sz * sx, sz); }
    }
    done();
  }

  function paintDisc(cx, cy, top) {
    const P = (R, t) => [cx + R * S * Math.cos(t), cy + R * S * Math.sin(t)];
    rubber(cx - 512, cy - 512, 1024, 1024, { chalk: top ? 1.1 : 0.6 });
    const done = region(cx - 512, cy - 512, 1024, 1024);
    // chalky bloom, broad
    for (let k = 0; k < (top ? 170 : 70); k++) {
      const [x, y] = P(rr(0.5, 0.8), rnd() * TAU);
      soft(c, x, y, rr(18, 90), [108, 100, 88], rr(0.05, 0.14) * (top ? 1 : 0.6));
    }
    // broad sun-bleached fades and dark water stains
    for (let k = 0; k < (top ? 18 : 8); k++) {
      const [x, y] = P(rr(0.55, 0.78), rnd() * TAU);
      soft(c, x, y, rr(70, 170), rnd() < 0.7 ? [116, 108, 94] : [8, 8, 7], rr(0.07, 0.14));
    }
    // sidewall ribs: moulded rings
    for (const [R, lw] of [[0.572, 5], [0.652, 6], [0.745, 8]]) {
      c.beginPath(); c.arc(cx, cy, R * S, 0, TAU); c.strokeStyle = "rgba(4,4,4,0.4)"; c.lineWidth = lw + 7; c.stroke();
      c.beginPath(); c.arc(cx, cy, R * S, 0, TAU); c.strokeStyle = "rgba(92,86,76,0.22)"; c.lineWidth = lw; c.stroke();
      g.beginPath(); g.arc(cx, cy, R * S, 0, TAU); g.strokeStyle = "rgba(255,255,255,0.35)"; g.lineWidth = lw + 8; g.stroke();
      g.beginPath(); g.arc(cx, cy, R * S, 0, TAU); g.strokeStyle = "rgba(255,255,255,0.7)"; g.lineWidth = lw; g.stroke();
    }
    // mud splashed near the bead and outer edge
    for (let k = 0; k < 260; k++) {
      const R = rnd() < 0.5 ? rr(0.48, 0.58) : rr(0.76, 0.81);
      const [x, y] = P(R, rnd() * TAU);
      soft(c, x, y, rr(4, 22), rnd() < 0.5 ? [84, 66, 46] : [64, 50, 36], rr(0.15, 0.5));
      if (k % 3 === 0) hsoft(x, y, rr(3, 10), 175, 0.4);
    }
    if (top) {
      // moulded lettering, tops towards the tread
      const arcText = (text, R, phi, px, space, wear) => {
        const font = `bold ${px}px "Arial Black", Impact, Arial, sans-serif`;
        c.font = font; g.font = font;
        const ws = [...text].map((ch) => c.measureText(ch).width + px * space);
        const total = ws.reduce((s, v) => s + v, 0);
        let a = phi - total / (R * S) / 2;
        [...text].forEach((ch, k) => {
          const am = a + ws[k] / (R * S) / 2; a += ws[k] / (R * S);
          const [x, y] = P(R, am);
          for (const pass of [0, 1, 2]) {
            const ctx = pass === 2 ? g : c;
            ctx.save(); ctx.translate(x + (pass === 0 ? 2 : 0), y + (pass === 0 ? 2 : 0)); ctx.rotate(am + Math.PI / 2);
            ctx.textAlign = "center"; ctx.textBaseline = "alphabetic";
            ctx.fillStyle = pass === 0 ? "rgba(3,3,3,0.55)" : pass === 1 ? "rgba(62,58,52,0.95)" : "rgba(255,255,255,0.8)";
            ctx.fillText(ch, 0, 0);
            if (pass === 1) { ctx.strokeStyle = "rgba(138,128,110,0.28)"; ctx.lineWidth = 1.2; ctx.strokeText(ch, -1, -1); }
            ctx.restore();
          }
        });
        for (let k = 0; k < wear; k++) {
          const [x, y] = P(R + rr(-0.01, 0.07), phi + rr(-0.5, 0.5) * (total / (R * S)));
          const r = rr(5, 16);
          soft(c, x, y, r, [38, 36, 33], 0.7); hsoft(x, y, r, 128, 0.8);
        }
      };
      arcText("HOLMDALE", 0.655, -Math.PI / 2, 70, 0.1, 26);
      arcText("FIELD KING  R-1  RADIAL", 0.585, -Math.PI / 2, 33, 0.14, 18);
      arcText("18.4-38  TUBELESS", 0.628, 0.02, 38, 0.12, 12);
      arcText("TRACTION RADIAL", 0.628, Math.PI, 30, 0.12, 12);
    }
    // crazing: fine cracks running round the sidewall
    const nCr = top ? 520 : 200;
    for (let k = 0; k < nCr; k++) {
      const R = rnd() < 0.7 ? rr(0.6, 0.745) : rr(0.5, 0.79), t0 = rnd() * TAU;
      const len = rr(0.03, 0.3) / R, steps = Math.max(3, Math.round((len * R * S) / 6));
      const pts = [];
      for (let s = 0; s <= steps; s++) { const [x, y] = P(R + (rnd() - 0.5) * 0.006 + Math.sin(s * 0.7 + k) * 0.0015, t0 + (s / steps) * len); pts.push([x, y]); }
      stroke(pts, rgba(3, 3, 3, rr(0.5, 0.85)), rr(1, 2.1), 40, 0.8, 1.6);
      if (k % 3 === 0) { stroke(pts.map((p) => [p[0] + 1.5, p[1] + 1.5]), "rgba(124,114,98,0.16)", 1.2); }
      if (k % 4 === 0) { const p = pts[(pts.length / 2) | 0]; const a = rnd() * TAU; stroke([p, [p[0] + Math.cos(a) * 8, p[1] + Math.sin(a) * 8]], "rgba(3,3,3,0.7)", 1.2, 40, 0.7); }
    }
    if (top) {
      // the split: a cut through the sidewall at the flex line, cords showing
      const t0 = SP_TH, half = 0.33, R0 = 0.70, pts = [];
      const edge = [], edge2 = [];
      for (let k = 0; k <= 26; k++) {
        const u = k / 26 * 2 - 1, w = 0.028 * Math.pow(Math.max(0, 1 - u * u), 0.7) + 0.003 + Math.sin(k * 2.1) * 0.003;
        const t = t0 + u * half, wob = Math.sin(k * 0.9) * 0.004;
        edge.push(P(R0 + wob + w, t)); edge2.push(P(R0 + wob - w * 0.9, t));
      }
      const poly = edge.concat(edge2.slice().reverse());
      for (const [ctx, col] of [[c, "rgb(7,6,6)"], [g, "rgb(14,14,14)"]]) { path(ctx, poly); ctx.closePath(); ctx.fillStyle = col; ctx.fill(); }
      // lifted lips, pale
      stroke(edge, "rgba(96,88,76,0.8)", 3, 220, 0.9, 4); stroke(edge2, "rgba(90,82,70,0.7)", 3, 220, 0.9, 4);
      // cords crossing the gap
      for (let k = 0; k < 34; k++) {
        const u = rr(-0.95, 0.95), t = t0 + u * half, w = 0.028 * Math.pow(Math.max(0, 1 - u * u), 0.7);
        const a = P(R0 + w * 0.95, t + rr(-0.02, 0.02)), b = P(R0 - w * 0.85, t + rr(-0.02, 0.02));
        const col = rnd() < 0.5 ? rgba(rr(132, 168), rr(122, 152), rr(98, 124), 0.9) : rgba(rr(70, 92), rr(56, 72), rr(40, 52), 0.9);
        stroke([a, [(a[0] + b[0]) / 2 + rr(-3, 3), (a[1] + b[1]) / 2 + rr(-3, 3)], b], col, rr(1.4, 3), 200, 0.8, 2);
      }
      // frayed ends sticking out
      for (let k = 0; k < 14; k++) {
        const u = rr(-0.9, 0.9), t = t0 + u * half, a = P(R0 + 0.012, t), ang = rr(-1.2, 1.2) - 1.57 + t;
        stroke([a, [a[0] + Math.cos(ang) * rr(8, 22), a[1] + Math.sin(ang) * rr(8, 22)]], "rgba(168,156,128,0.8)", 1.4, 200, 0.7, 1.6);
      }
      // dust and mud settled in the cut
      for (let k = 0; k < 90; k++) { const [x, y] = P(R0 + rr(-0.02, 0.02), t0 + rr(-half, half)); soft(c, x, y, rr(3, 9), [104, 90, 68], rr(0.1, 0.35)); }
    }
    // dust settled on the top face, in the rings and over the rubber
    for (let k = 0; k < (top ? 5200 : 2000); k++) {
      const [x, y] = P(rr(0.48, 0.8), rnd() * TAU), sz = 1 + ((rnd() * 2.6) | 0);
      c.fillStyle = rgba(rr(120, 150), rr(110, 138), rr(94, 120), rr(0.08, 0.22)); c.fillRect(x, y, sz, sz);
    }
    // dried grass and straw caught at the outer edge
    for (let k = 0; k < 160; k++) {
      const [x, y] = P(rr(0.74, 0.8), rnd() * TAU), a = rnd() * TAU, l = rr(7, 24);
      stroke([[x, y], [x + Math.cos(a) * l, y + Math.sin(a) * l]], rgba(rr(116, 160), rr(104, 144), rr(70, 96), 0.75), rr(1, 2), 180, 0.6);
    }
    // scuffs: short pale strokes, most low down on the outside
    for (let k = 0; k < (top ? 260 : 120); k++) {
      const [x, y] = P(rnd() < 0.6 ? rr(0.7, 0.8) : rr(0.5, 0.8), rnd() * TAU), a = rnd() * TAU, l = rr(6, 30);
      stroke([[x, y], [x + Math.cos(a) * l, y + Math.sin(a) * l]], rgba(110, 102, 90, rr(0.2, 0.5)), rr(1, 2.2), 90, 0.5);
    }
    // bald, smoother patches
    for (let k = 0; k < 7; k++) { const [x, y] = P(rr(0.6, 0.76), rnd() * TAU); const r = rr(20, 50); soft(c, x, y, r, [30, 29, 27], 0.5); hsoft(x, y, r, 128, 0.5); }
    done();
  }

  function paintCrown() {
    const y0 = 1024, h = 256, R0 = LEAN, pitchM = R0 * PITCH;
    rubber(0, y0, W, h, { chalk: 0.7, wrap: true });
    const lugDist = (x, y) => {
      const th = (x / W) * TAU, arc = y / CA;
      let s, off;
      if (arc <= ARC_F) { s = ARC_F - arc; off = 0; } else { s = arc - ARC_F; off = STAG * R0; }
      if (s > 0.27) return 1;
      const q = (((R0 * th + s - off) % pitchM) + pitchM) % pitchM;
      return Math.min(q, pitchM - q) * 0.7071;
    };
    const done = region(0, y0, W, h);
    // shadow close to the lug feet
    for (let k = 0; k < 9000; k++) {
      const x = rnd() * W, y = rnd() * h, d = lugDist(x, y);
      if (d > 0.03 && d < 0.07) { soft(c, x, y0 + y, rr(3, 8), [16, 13, 10], rr(0.15, 0.4)); }
    }
    // dried earth packed between the lugs
    const dirt = [[104, 86, 62], [88, 70, 50], [122, 104, 78], [72, 58, 42], [140, 122, 92], [96, 80, 56]];
    for (let k = 0; k < 24000; k++) {
      const x = rnd() * W, y = rnd() * h, d = lugDist(x, y);
      if (rnd() > smooth(0.05, 0.085, d)) continue;
      const col = dirt[(rnd() * dirt.length) | 0], r = rr(2, 8), a = rr(0.35, 0.85);
      soft(c, x, y0 + y, r, col, a);
      if (k % 2 === 0) hsoft(x, y0 + y, r, rr(150, 200), 0.45);
    }
    // cracks in the dried earth, and the bottom of the grooves
    for (let k = 0; k < 700; k++) {
      const x = rnd() * W, y = rnd() * h;
      if (lugDist(x, y) < 0.06) continue;
      let px = x, py = y0 + y; const pts = [[px, py]];
      for (let s = 0; s < 5; s++) { px += rr(-9, 9); py += rr(-6, 6); pts.push([px, py]); }
      stroke(pts, "rgba(28,22,16,0.75)", rr(1, 1.8), 30, 0.7, 1.5);
    }
    // grass and straw stuck in the earth
    for (let k = 0; k < 1100; k++) {
      const x = rnd() * W, y = rnd() * h;
      if (lugDist(x, y) < 0.055) continue;
      const a = rnd() * TAU, l = rr(8, 30);
      stroke([[x, y0 + y], [x + Math.cos(a) * l, y0 + y + Math.sin(a) * l * 0.7]],
        rgba(rr(124, 170), rr(112, 150), rr(76, 100), rr(0.55, 0.85)), rr(1, 2), 190, 0.6);
    }
    // dust and chalk specks on the rubber that shows
    for (let k = 0; k < 9000; k++) {
      const x = rnd() * W, y = rnd() * h, sz = 1 + ((rnd() * 2.6) | 0);
      c.fillStyle = rgba(rr(110, 150), rr(100, 134), rr(86, 114), rr(0.08, 0.2)); c.fillRect(x, y0 + y, sz, sz);
    }
    // a bald, smooth patch on the crown, and scuffs
    for (let k = 0; k < 5; k++) { const x = rnd() * W, y = y0 + rr(60, 200), r = rr(40, 90); soft(c, x, y, r, [48, 46, 42], 0.35, 2); hsoft(x, y, r, 128, 0.5, 2); }
    for (let k = 0; k < 160; k++) {
      const x = rnd() * W, y = y0 + rnd() * h, l = rr(8, 36), a = rnd() * TAU;
      stroke([[x, y], [x + Math.cos(a) * l, y + Math.sin(a) * l * 0.7]], rgba(120, 110, 96, rr(0.2, 0.45)), rr(1, 2), 90, 0.5);
    }
    done();
  }

  function paintLug(r) {
    const y0 = 1280 + 96 * r, done = region(0, y0, 1024, 96);
    rubber(0, y0, 1024, 96, { sx: 4, chalk: 0.5 });
    // worn top: smooth, greyer, the tips worn round
    for (let k = 0; k < 14; k++) { const x = rnd() * 1024, y = y0 + rr(28, 68), rd = rr(10, 28); soft(c, x, y, rd, [94, 86, 74], rr(0.08, 0.2), 6); hsoft(x, y, rd, 128, 0.45, 6); }
    const wg = c.createLinearGradient(0, 0, 1024, 0);
    wg.addColorStop(0, "rgba(80,74,64,0.28)"); wg.addColorStop(0.18, "rgba(80,74,64,0)"); wg.addColorStop(0.8, "rgba(96,88,76,0)"); wg.addColorStop(1, "rgba(104,96,82,0.4)");
    c.fillStyle = wg; c.fillRect(0, y0 + 24, 1024, 48);
    // earth caught low on the lug sides
    for (const [ya, yb, yc2] of [[y0, y0 + 20, y0 + 6], [y0 + 96, y0 + 76, y0 + 90]]) {
      const gr = c.createLinearGradient(0, ya, 0, yb);
      gr.addColorStop(0, "rgba(92,74,52,0.85)"); gr.addColorStop(1, "rgba(92,74,52,0)");
      c.fillStyle = gr; c.fillRect(0, Math.min(ya, yb), 1024, 20);
      for (let k = 0; k < 90; k++) { soft(c, rnd() * 1024, yc2 + rr(-6, 6), rr(3, 9), rnd() < 0.5 ? [118, 98, 72] : [70, 56, 40], rr(0.2, 0.6), 4); }
    }
    // deep cracks across the lug
    for (let k = 0; k < 36; k++) {
      const x = rnd() * 1024, yA = y0 + (rnd() < 0.5 ? rr(26, 40) : rr(2, 22)), l = rr(8, 36);
      stroke([[x, yA], [x + rr(-4, 4), yA + l * 0.5], [x + rr(-8, 8), yA + l]], rgba(3, 3, 3, rr(0.5, 0.85)), 1.6, 30, 0.8, 1.8);
    }
    // scuffs along the lug and dust on top
    for (let k = 0; k < 30; k++) { const x = rnd() * 1000, y = y0 + rr(28, 68), l = rr(30, 140); stroke([[x, y], [x + l, y + rr(-2, 2)]], rgba(124, 114, 100, rr(0.15, 0.4)), 1.3, 90, 0.5); }
    for (let k = 0; k < 160; k++) { soft(c, rnd() * 1024, y0 + rr(26, 70), rr(2, 5), [126, 116, 100], rr(0.06, 0.16), 4); }
    done();
  }

  function paintLiner() {
    const x0 = 1024, y0 = 1280, w = 1024, h = 160, done = region(x0, y0, w, h);
    rubber(x0, y0, w, h, { chalk: 0.3, sx: 1.4 });
    for (let k = 0; k < 160; k++) soft(c, x0 + rnd() * w, y0 + rnd() * h, rr(6, 30), [96, 82, 62], rr(0.06, 0.2), 1.6);
    for (let k = 0; k < 60; k++) soft(c, x0 + rnd() * w, y0 + rnd() * h, rr(14, 50), rnd() < 0.5 ? [118, 110, 96] : [6, 6, 5], rr(0.08, 0.18), 3);
    for (let k = 0; k < 90; k++) { const x = x0 + rnd() * w, y = y0 + rnd() * h; stroke([[x, y], [x + rr(-4, 4), y + rr(20, 60)]], rgba(124, 112, 94, rr(0.1, 0.25)), rr(1, 3), 90, 0.5); }
    for (let k = 0; k < 40; k++) { const x = x0 + rnd() * w, y = y0 + rnd() * h; let px = x, py = y; const pts = [[px, py]]; for (let q = 0; q < 6; q++) { px += rr(6, 22); py += rr(-5, 5); pts.push([px, py]); } stroke(pts, "rgba(3,3,3,0.55)", 1.2, 50, 0.7); }
    for (let k = 0; k < 4000; k++) { c.fillStyle = rgba(rr(100, 140), rr(90, 124), rr(76, 104), rr(0.06, 0.16)); c.fillRect(x0 + rnd() * w, y0 + rnd() * h, 2, 2); }
    done();
  }

  // paint it all
  c.fillStyle = "rgb(36,34,31)"; c.fillRect(0, 0, W, W);
  g.fillStyle = "rgb(128,128,128)"; g.fillRect(0, 0, W, W);
  paintDisc(512, 512, true);
  paintDisc(1536, 512, false);
  paintCrown();
  for (let r = 0; r < 8; r++) paintLug(r);
  paintLiner();

  // normal map from the height canvas
  const hd = g.getImageData(0, 0, W, W).data;
  let hf = new Float32Array(W * W), tmp = new Float32Array(W * W);
  for (let i = 0; i < W * W; i++) hf[i] = hd[4 * i] / 255;
  for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) {   // soften, so edges are not razor sharp
    const i = y * W + x; tmp[i] = (hf[y * W + Math.max(0, x - 1)] + 2 * hf[i] + hf[y * W + Math.min(W - 1, x + 1)]) / 4;
  }
  for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x; hf[i] = (tmp[Math.max(0, y - 1) * W + x] + 2 * tmp[i] + tmp[Math.min(W - 1, y + 1) * W + x]) / 4;
  }
  const cvN = mkc(), nctx = cvN.getContext("2d"), nimg = nctx.createImageData(W, W), nd = nimg.data, K = 5.0;
  for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x;
    const dx = hf[y * W + Math.min(W - 1, x + 1)] - hf[y * W + Math.max(0, x - 1)];
    const dy = hf[Math.min(W - 1, y + 1) * W + x] - hf[Math.max(0, y - 1) * W + x];
    let nx = -dx * K, ny = dy * K, nz = 1; const l = Math.hypot(nx, ny, nz); nx /= l; ny /= l; nz /= l;
    nd[4 * i] = (nx * 0.5 + 0.5) * 255; nd[4 * i + 1] = (ny * 0.5 + 0.5) * 255; nd[4 * i + 2] = (nz * 0.5 + 0.5) * 255; nd[4 * i + 3] = 255;
  }
  nctx.putImageData(nimg, 0, 0);

  const map = new THREE.CanvasTexture(cvC); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
  const nmap = new THREE.CanvasTexture(cvN); nmap.colorSpace = THREE.NoColorSpace; nmap.anisotropy = 8;

  // ---------- build the mesh ----------
  const acc = new Acc();
  const uvTop = (cx) => (pt, th) => [(cx + pt[0] * S * Math.cos(th)) / W, 1 - (512 + pt[0] * S * Math.sin(th)) / W];
  const arcOf = new Map([[D, 0], [E, dist2(D, E)], [F, ARC_F], [Eb, ARC_F + dist2(F, Eb)], [Cb, ARC_F + dist2(F, Eb) + dist2(Eb, Cb)]]);
  const uvCrown = (pt, th) => [th / TAU, 1 - (1024 + arcOf.get(pt) * CA) / W];
  const uvLiner = (pt, th) => [(1024 + (th / TAU) * 1024) / W, 1 - (1280 + ((0.185 - pt[1]) / 0.37) * 160) / W];
  const hintOf = (P, Q) => { const dR = Q[0] - P[0], dh = Q[1] - P[1], l = Math.hypot(dR, dh); return [-dh / l, dR / l]; };
  const loop = [
    [A, B, uvTop(512)], [B, C, uvTop(512)], [C, G, uvTop(512)], [G, D, uvTop(512)],
    [D, E, uvCrown], [E, F, uvCrown], [F, Eb, uvCrown], [Eb, Cb, uvCrown],
    [Cb, Ab, uvTop(1536)],
  ];
  for (const [P, Q, uvf] of loop) bodyStrip(acc, P, Q, uvf, "main", hintOf(P, Q));
  bodyStrip(acc, Ab, A, uvLiner, "liner", [-1, 0]);   // the hole's inner wall, facing the axle
  bodyNormals(acc);

  // lugs
  const lrng = seeded(77);
  const worn = new Map([[3, 0.62], [4, 0.8], [11, 0.55], [16, 0.7], [20, 0.5]]);
  const brokenBot = new Map([[5, 0.4], [6, 0.7], [14, 0.6]]);
  for (let i = 0; i < NL; i++) {
    const hs = (worn.get(i) || 1) * (0.94 + lrng() * 0.06);
    addLug(acc, 1, i * PITCH, Math.floor(lrng() * 8), hs, 0.96 + lrng() * 0.08);
  }
  for (let i = 0; i < NL; i++) {
    const hs = (brokenBot.get(i) || 1) * (0.94 + lrng() * 0.06);
    addLug(acc, -1, i * PITCH + STAG, Math.floor(lrng() * 8), hs, 0.96 + lrng() * 0.08);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(acc.p, 3));
  geo.setAttribute("normal", new THREE.Float32BufferAttribute(acc.n, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(acc.uv, 2));
  geo.setIndex(acc.i);
  geo.computeBoundingSphere();

  const mat = new THREE.MeshStandardMaterial({ map, normalMap: nmap, normalScale: new THREE.Vector2(1, 1), roughness: 0.95, metalness: 0 });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = "tractor-tire";
  const grp = new THREE.Group();
  grp.name = "tractor tire";
  grp.add(mesh);
  return grp;
}
