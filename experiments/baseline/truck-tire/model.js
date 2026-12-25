import * as THREE from "three";

// Truck tire, 295/75R22.5 drive tire, lying flat: the baseline. Metres, Y up, origin on the ground under the middle.
// Casing: three rings a side (shoulder, bulge, lip) and the wall of the hole. Crown: only where the cap has gone.
// Retread cap: stands in for the crown over the other half, then peels off. Its lugs are real, its V is not.

const S = 0.001;            // mm to metres
const CY = 149;             // centre height of the casing section
const PROFILE = [[286, 96], [300, 116], [400, 149], [481, 118]]; // the detailed section, which the texture is laid out by
const R_BASE = 481, R_TOP = 507, HWR = 130;
const PH = [0, 0.54, 0.64, 0.86]; // lug top start, top end, groove start, groove end, in lug pitches
const SK = 0.28;            // the shoulder teeth sit this far back from the painted pitch
const SIG_END = 9.54, SIG_PEEL = 6;
const LUG_WEAR = [0, 3, 1, 7, 2, 9, 4, 1, 5, 2];

const W = 1024;
const REG = {
  top: [0, 230], bot: [230, 460], crown: [460, 530], inner: [530, 590],
  capTop: [590, 790], capEdge: [790, 840], capUnder: [840, 940], end: [940, 1024],
};
const vOf = (y) => 1 - y / W;

function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* ---------------- geometry ---------------- */

const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const unit = (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

// an indexed mesh: corners are { p, n, uv }, triangles turn to face the way their normals point
function makeMesh() {
  const pos = [], nor = [], uv = [], idx = [];
  const add = (c) => { if (c.i === undefined) { c.i = pos.length / 3; pos.push(c.p[0] * S, c.p[1] * S, c.p[2] * S); nor.push(...c.n); uv.push(...c.uv); } return c.i; };
  const tri = (a, b, c) => {
    const f = cross(sub(b.p, a.p), sub(c.p, a.p));
    const n = [a.n[0] + b.n[0] + c.n[0], a.n[1] + b.n[1] + c.n[1], a.n[2] + b.n[2] + c.n[2]];
    if (dot(f, n) >= 0) idx.push(add(a), add(b), add(c)); else idx.push(add(a), add(c), add(b));
  };
  // one face of several triangles, one normal, hard at its edges
  const face = (corners, tris, inside, lean) => {
    let n = [0, 0, 0];
    for (const [i, j, k] of tris) {
      const a = corners[i].p, f = cross(sub(corners[j].p, a), sub(corners[k].p, a));
      const m = sub(a, inside), s = dot(f, m) < 0 ? -1 : 1;
      n = [n[0] + s * f[0], n[1] + s * f[1], n[2] + s * f[2]];
    }
    n = unit(n);
    if (lean) n = unit([n[0] + lean[0], n[1] + lean[1], n[2] + lean[2]]);
    const cs = corners.map((c) => ({ ...c, n }));
    for (const [i, j, k] of tris) tri(cs[i], cs[j], cs[k]);
  };
  const done = () => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    return g;
  };
  return { tri, face, done };
}

// cumulative length along the sidewall profile
const PLEN = [0];
for (let i = 1; i < PROFILE.length; i++) PLEN.push(PLEN[i - 1] + Math.hypot(PROFILE[i][0] - PROFILE[i - 1][0], PROFILE[i][1] - PROFILE[i - 1][1]));
const PTOT = PLEN[PLEN.length - 1];
function pOfRadius(r) {
  for (let i = 1; i < PROFILE.length; i++) {
    if (r <= PROFILE[i][0]) { const f = (r - PROFILE[i - 1][0]) / (PROFILE[i][0] - PROFILE[i - 1][0]); return (PLEN[i - 1] + f * (PLEN[i] - PLEN[i - 1])) / PTOT; }
  }
  return 1;
}
const yOfP = (reg, p) => reg[1] - 2 - p * (reg[1] - reg[0] - 4);

// Shoulder corners, in degrees. Bare half: every 14. Under the cap: one in the middle of each groove, where it shows.
const PEEL_DEG = 100, GROOVE0 = PEEL_DEG + 360 + 30 * (0.75 - SK - SIG_PEEL); // 294.1
const BARE = Array.from({ length: 13 }, (_, i) => PEEL_DEG + (172 * i) / 12);
const SHOULDER = [GROOVE0 - 210, ...BARE, ...Array.from({ length: 6 }, (_, k) => GROOVE0 + 30 * k)]; // 84.1 round to 444.1
const even = (n, from = 90) => Array.from({ length: n + 1 }, (_, i) => from + (360 * i) / n);

// a ring of corners: radius, height, normal as [out, up], texture row
const ring = (degs, rad, y, n, row) => degs.map((d) => {
  let r = rad;
  const a = (d * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a), [no, nu] = unit([n[0], n[1], 0]);
  if (!rad) r = d < PEEL_DEG - 1 || d > 273 ? R_BASE + 6 : R_BASE; // the shoulder: out a little in the grooves, to hold the width
  return { d, p: [r * c, y, r * s], n: [no * c, nu, no * s], uv: [d / 360, vOf(row)] };
});
// joins two rings that may have different side counts
function stitch(m, A, B) {
  let i = 0, j = 0;
  while (i < A.length - 1 || j < B.length - 1) {
    const goA = j === B.length - 1 || (i < A.length - 1 && A[i].d + A[i + 1].d <= B[j].d + B[j + 1].d);
    if (goA) { m.tri(A[i], A[i + 1], B[j]); i++; } else { m.tri(A[i], B[j + 1], B[j]); j++; }
  }
}

function buildCasing() {
  const m = makeMesh();
  const LIP = [287, 107], lipP = (PLEN[2] - Math.hypot(400 - LIP[0], 149 - LIP[1])) / PTOT;
  for (const side of [1, -1]) {
    const reg = side > 0 ? REG.top : REG.bot;
    const shoulder = ring(SHOULDER, null, CY + side * 118, [0.357, side * 0.934], yOfP(reg, 1));
    const bulge = ring(even(side > 0 ? 18 : 14), side > 0 ? 402 : 404, CY + side * 149, [0.04, side], yOfP(reg, PLEN[2] / PTOT));
    const lip = ring(even(18), LIP[0], CY + side * LIP[1], [-0.75, side * 0.66], yOfP(reg, lipP));
    stitch(m, shoulder, bulge);
    stitch(m, bulge, lip);
  }
  stitch(m, ring(even(18), LIP[0], CY + LIP[1], [-0.93, 0.37], REG.inner[0] + 2), ring(even(18), LIP[0], CY - LIP[1], [-0.93, -0.37], REG.inner[1] - 2));
  return m.done();
}

function buildCrown() {
  const m = makeMesh();
  const degs = BARE; // it stops just under the cap at both ends
  stitch(m, ring(degs, null, CY + 118, [1, 0], REG.crown[0] + 2), ring(degs, null, CY - 118, [1, 0], REG.crown[1] - 2));
  return m.done();
}

// ---- the retread cap strip ----
// The strip's centre line is integrated as a frame (T along, N out through the lugs, B across the width).
// On the crown it follows the ring; past SIG_PEEL it lifts away: first a kick outward, then the frame
// twists about T so the curl plane tips up, and the strip arcs up and out with a tightening curl.
const RMID = R_BASE + 13;
const PITCH_MM = (2 * Math.PI * RMID) / 12;
const PHI_B = (100 * Math.PI) / 180;
const L_PEEL = (SIG_END - SIG_PEEL) * PITCH_MM;
const TWIST = 1.3;
const DS = 3;
const S_MIN = (0 - SK - SIG_PEEL - 0.05) * PITCH_MM, S_MAX = L_PEEL + 20;
const sstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
function rot(v, ax, ang) {
  const c = Math.cos(ang), sn = Math.sin(ang), d = ax[0] * v[0] + ax[1] * v[1] + ax[2] * v[2];
  const cr = [ax[1] * v[2] - ax[2] * v[1], ax[2] * v[0] - ax[0] * v[2], ax[0] * v[1] - ax[1] * v[0]];
  return [v[0] * c + cr[0] * sn + ax[0] * d * (1 - c), v[1] * c + cr[1] * sn + ax[1] * d * (1 - c), v[2] * c + cr[2] * sn + ax[2] * d * (1 - c)];
}
function omega(s) {
  if (s <= 0) return [0, -1 / RMID];
  const u = s / L_PEEL;
  const Rc = RMID + (300 - RMID) * sstep(0, 0.65, u);
  let b = -1 / Rc;
  const k = Math.sin(Math.PI * Math.min(1, Math.max(0, (s - 40) / 150)));
  b += 0.0055 * k * k;
  const w = Math.min(1, Math.max(0, (u - 0.1) / 0.75));
  const a = -(TWIST / (0.75 * L_PEEL)) * 6 * w * (1 - w);
  return [a, b];
}
function advance(f, ds, s) {
  const [a, b] = omega(s);
  const w = [a * f.T[0] + b * f.B[0], a * f.T[1] + b * f.B[1], a * f.T[2] + b * f.B[2]];
  const m = Math.hypot(w[0], w[1], w[2]);
  let { C, T, N, B } = f;
  if (m > 1e-12) {
    const ax = [w[0] / m, w[1] / m, w[2] / m], ang = (m * ds) / 2;
    T = rot(T, ax, ang); N = rot(N, ax, ang); B = rot(B, ax, ang);
    C = [C[0] + T[0] * ds, C[1] + T[1] * ds, C[2] + T[2] * ds];
    T = rot(T, ax, ang); N = rot(N, ax, ang); B = rot(B, ax, ang);
  } else C = [C[0] + T[0] * ds, C[1] + T[1] * ds, C[2] + T[2] * ds];
  return { C, T, N, B };
}
const FR0 = { C: [RMID * Math.cos(PHI_B), CY, RMID * Math.sin(PHI_B)], T: [-Math.sin(PHI_B), 0, Math.cos(PHI_B)], N: [Math.cos(PHI_B), 0, Math.sin(PHI_B)], B: [0, 1, 0] };
const FRAMES = (() => {
  const nb = Math.ceil(-S_MIN / DS), nf = Math.ceil(S_MAX / DS);
  const arr = new Array(nb + nf + 1);
  arr[nb] = FR0;
  let f = FR0;
  for (let i = 1; i <= nf; i++) { f = advance(f, DS, (i - 0.5) * DS); arr[nb + i] = f; }
  f = FR0;
  for (let i = 1; i <= nb; i++) { f = advance(f, -DS, -(i - 0.5) * DS); arr[nb - i] = f; }
  return { arr, nb };
})();
function frameAt(s) {
  const x = Math.min(FRAMES.arr.length - 1.001, Math.max(0, s / DS + FRAMES.nb));
  const i = Math.floor(x), t = x - i, A = FRAMES.arr[i], B = FRAMES.arr[i + 1];
  const l = (p, q) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t];
  return { C: l(A.C, B.C), N: l(A.N, B.N), B: l(A.B, B.B) };
}
function capPos(sig, h, q) {
  const f = frameAt((sig - SIG_PEEL) * PITCH_MM);
  return [f.C[0] + h * f.B[0] + (q - 13) * f.N[0], f.C[1] + h * f.B[1] + (q - 13) * f.N[1], f.C[2] + h * f.B[2] + (q - 13) * f.N[2]];
}

// A lug station has four corners: two on the tread, two at the foot of its walls. A groove station has one a side,
// so the walls run out to nothing there and the groove's floor needs none.
function capStations() {
  const st = [];
  for (let k = 0; k < 10; k++) for (let j = 0; j < 4; j++) {
    const sig = k + PH[j];
    if (sig > SIG_END + 1e-6) continue;
    const on = sig <= SIG_PEEL + 1e-6;
    if (j < 2) {
      const q = R_TOP - LUG_WEAR[k] - R_BASE;
      // on the tire the foot sinks into the sidewall; peeled, it is the strip's flat back
      const foot = on ? (k === 0 ? [127, -36] : [129, -45]) : [HWR, k === 6 ? -10 : 0];
      st.push({ sig, lug: true, top: [on ? 116 : HWR - 0.3 * q, q], foot });
    } else st.push({ sig, lug: false, top: on ? [119.5, -1] : [104, 2], foot: on ? [119.5, -1] : [104, 2] });
  }
  return st;
}

function buildCap() {
  const m = makeMesh();
  const uOf = (sig) => (sig + 0.4) / (SIG_END + 0.6);
  const across = (reg, h) => vOf(reg[0] + 2 + ((HWR - h) / (2 * HWR)) * (reg[1] - reg[0] - 4));
  const wallV = (q) => vOf(REG.capEdge[1] - 2 - (Math.max(0, q) / 26) * (REG.capEdge[1] - REG.capEdge[0] - 4));
  const st = capStations(), end = st.length - 1;
  const rows = st.map((s, i) => {
    const u = uOf(s.sig), sg = s.sig - SK;
    const at = (h, q) => capPos(i === end && h > 0 ? sg + 0.12 : sg, h, q); // the broken end is slanted
    const o = { s, u };
    // the front edge of a lug is notched back in the middle: what is left of the V, and the waist of the outline
    if (s.lug && s.sig % 1 === 0 && s.sig > 0 && s.sig < 9) o.tC = { p: capPos(s.sig, 0, s.top[1] - 9), uv: [uOf(s.sig + SK), across(REG.capTop, 0)] };
    for (const [name, side] of [["L", -1], ["R", 1]]) {
      const t = at(side * s.top[0], s.top[1]), f = at(side * s.foot[0], s.foot[1]);
      o["t" + name] = { p: t, uv: [u, across(REG.capTop, side * s.top[0])] };
      o["wt" + name] = { p: t, uv: [u, wallV(s.lug ? s.top[1] : 0)] };
      o["wf" + name] = { p: f, uv: [u, wallV(0)] };
      o["u" + name] = { p: f, uv: [u, across(REG.capUnder, side * s.foot[0])], n: [0, 0, 0] };
    }
    return o;
  });
  // the tread runs on to a point past the broken end
  const tip = { p: capPos(SIG_END - 0.08, 0, rows[end].s.top[1] - 9), uv: [uOf(SIG_END + 0.2), across(REG.capTop, 0)] };
  const quad = [[0, 1, 2], [0, 2, 3]];
  for (let j = 0; j < end; j++) {
    const A = rows[j], B = rows[j + 1], sm = (A.s.sig + B.s.sig) / 2 - SK;
    const inTop = capPos(sm, 0, -300), mid = capPos(sm, 0, 0);
    if (j === end - 1) m.face([A.tL, A.tR, B.tR, tip, B.tL], [[0, 1, 3], [1, 2, 3], [0, 3, 4]], inTop);
    else if (A.tC) m.face([A.tL, A.tC, A.tR, B.tR, B.tL], [[0, 1, 4], [1, 2, 3], [1, 3, 4]], inTop);
    else {
      const N = frameAt((sm - SIG_PEEL) * PITCH_MM).N, lean = A.s.lug !== B.s.lug ? [N[0] * 0.5, N[1] * 0.5, N[2] * 0.5] : null; // ramps
      if (B.tC) {
        m.face([A.tL, A.tR, B.tC], [[0, 1, 2]], inTop, lean);
        m.face([A.tR, B.tR, B.tC], [[0, 1, 2]], inTop, lean);
        m.face([A.tL, B.tC, B.tL], [[0, 1, 2]], inTop, lean);
      } else m.face([A.tL, A.tR, B.tR, B.tL], quad, inTop, lean);
    }
    for (const s of ["L", "R"]) {
      if (A.s.lug && B.s.lug) m.face([A["wt" + s], B["wt" + s], B["wf" + s], A["wf" + s]], quad, mid);
      else if (A.s.lug) m.face([A["wt" + s], B["wf" + s], A["wf" + s]], [[0, 1, 2]], mid);
      else if (B.s.lug) m.face([A["wf" + s], B["wt" + s], B["wf" + s]], [[0, 1, 2]], mid);
    }
  }
  // the back of the peeled part, shaded smooth along the curl
  const back = rows.filter((r) => r.s.sig >= SIG_PEEL - 1e-6);
  for (const r of back) { const f = frameAt((r.s.sig - SK - SIG_PEEL) * PITCH_MM), n = unit([-f.N[0], -f.N[1], -f.N[2]]); r.uL.n = n; r.uR.n = n; }
  for (let j = 0; j < back.length - 1; j++) { const A = back[j], B = back[j + 1]; m.tri(A.uL, A.uR, B.uR); m.tri(A.uL, B.uR, B.uL); }
  // cut face at the start, broken face at the free end, both on the cord texture
  const endV = (vv) => vOf(REG.end[0] + 2 + vv * (REG.end[1] - REG.end[0] - 4));
  const c = (p, u, v) => ({ p, uv: [u, endV(v)] });
  const s0 = rows[0], s1 = rows[end];
  m.face([c(s0.wfL.p, 0.05, 1), c(s0.tL.p, 0.1, 0), c(s0.tR.p, 0.45, 0), c(s0.wfR.p, 0.5, 1)], quad, capPos(0.3, 0, 13));
  m.face([c(s1.wfL.p, 0.55, 1), c(s1.tL.p, 0.6, 0), c(tip.p, 0.8, 0), c(s1.tR.p, 0.95, 0), c(s1.wfR.p, 1, 1)], [[0, 1, 2], [0, 2, 4], [2, 3, 4]], capPos(SIG_END - 0.6, 0, 13));
  return m.done();
}

/* ---------------- textures ---------------- */

function makeCanvas() { const c = document.createElement("canvas"); c.width = W; c.height = W; return c; }
const rgba = (c, a) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;

function paint() {
  const col = makeCanvas(), hgt = makeCanvas();
  const C = col.getContext("2d"), H = hgt.getContext("2d");
  C.fillStyle = "rgb(30,29,28)"; C.fillRect(0, 0, W, W);
  H.fillStyle = "rgb(128,128,128)"; H.fillRect(0, 0, W, W);
  const R = mulberry32(7771);
  const rr = (a, b) => a + (b - a) * R();

  const clip = (reg, fn) => { for (const c of [C, H]) { c.save(); c.beginPath(); c.rect(0, reg[0], W, reg[1] - reg[0]); c.clip(); } fn(); for (const c of [C, H]) c.restore(); };
  const blob = (ctx, x, y, rx, ry, color, alpha) => {
    for (const dx of [-W, 0, W]) {
      if (x + dx + rx < 0 || x + dx - rx > W) continue;
      ctx.save(); ctx.translate(x + dx, y); ctx.scale(rx, ry);
      const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
      g.addColorStop(0, rgba(color, alpha)); g.addColorStop(1, rgba(color, 0));
      ctx.fillStyle = g; ctx.fillRect(-1, -1, 2, 2); ctx.restore();
    }
  };
  const specks = (reg, n, light, dark, size = 3) => {
    clip(reg, () => {
      for (let i = 0; i < n; i++) {
        const x = R() * W, y = rr(reg[0], reg[1]), s = 1 + Math.floor(R() * size);
        const l = R() < 0.5;
        C.fillStyle = l ? rgba(light, rr(0.1, 0.45)) : rgba(dark, rr(0.15, 0.5));
        C.fillRect(x, y, s, s * (R() < 0.3 ? 2 : 1));
        const g = 128 + (l ? 1 : -1) * rr(5, 22);
        H.fillStyle = `rgba(${g},${g},${g},0.7)`; H.fillRect(x, y, s, s);
      }
    });
  };
  const cracks = (reg, n, lenMin, lenMax, vert = 0.15) => {
    clip(reg, () => {
      for (let i = 0; i < n; i++) {
        let x = R() * W, y = rr(reg[0], reg[1]);
        let a = R() < vert ? Math.PI / 2 + rr(-0.4, 0.4) : rr(-0.35, 0.35);
        const len = rr(lenMin, lenMax);
        const pts = [[x, y]];
        for (let d = 0; d < len; d += rr(3, 7)) { a += rr(-0.5, 0.5); x += Math.cos(a) * 5; y += Math.sin(a) * 5; pts.push([x, y]); }
        for (const [ctx, st, lw, dy] of [[C, "rgba(6,6,6,0.8)", 1.1, 0], [C, "rgba(120,108,92,0.26)", 1, 1], [H, "rgba(40,40,40,0.9)", 1.6, 0]]) {
          ctx.strokeStyle = st; ctx.lineWidth = lw; ctx.beginPath();
          pts.forEach((p, k) => (k ? ctx.lineTo(p[0], p[1] + dy) : ctx.moveTo(p[0], p[1] + dy))); ctx.stroke();
        }
      }
    });
  };
  // fine crazing running round the tire in rings: many short, nearly straight, dark strokes
  const ringCracks = (reg, n, yLo, yHi) => {
    clip(reg, () => {
      for (let i = 0; i < n; i++) {
        const y = reg[0] + rr(yLo, yHi) * (reg[1] - reg[0]), x = R() * W, l = rr(5, 26), dy = rr(-1.2, 1.2);
        for (const [ctx, st, lw] of [[C, "rgba(4,4,4,0.62)", 1], [H, "rgba(70,70,70,0.75)", 1.2]]) {
          ctx.strokeStyle = st; ctx.lineWidth = lw; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + l * 0.5, y + dy * 0.3); ctx.lineTo(x + l, y + dy); ctx.stroke();
        }
      }
    });
  };
  const scratches = (reg, n, biasLow) => {
    clip(reg, () => {
      for (let i = 0; i < n; i++) {
        const t = biasLow ? Math.pow(R(), 0.6) : R();
        const x = R() * W, y = reg[0] + (biasLow ? 1 - t : t) * (reg[1] - reg[0]);
        const a = rr(-0.5, 0.5) + (R() < 0.3 ? 1.2 : 0), l = rr(8, 45);
        C.strokeStyle = R() < 0.7 ? rgba([128, 120, 108], rr(0.12, 0.4)) : rgba([6, 6, 6], 0.5);
        C.lineWidth = rr(0.6, 1.4); C.beginPath(); C.moveTo(x, y); C.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); C.stroke();
        H.strokeStyle = "rgba(95,95,95,0.5)"; H.lineWidth = 1; H.beginPath(); H.moveTo(x, y); H.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); H.stroke();
      }
    });
  };
  const streak = (reg, n, color, aMax, wMin, wMax, lMin, lMax) => {
    clip(reg, () => {
      for (let i = 0; i < n; i++) {
        const x = R() * W, y = rr(reg[0], reg[1]), w = rr(wMin, wMax), l = rr(lMin, lMax);
        const g = C.createLinearGradient(0, y, 0, y + l);
        g.addColorStop(0, rgba(color, rr(aMax * 0.4, aMax))); g.addColorStop(1, rgba(color, 0));
        C.fillStyle = g; C.fillRect(x, y, w, l);
      }
    });
  };

  /* ---- sidewalls ---- */
  const sidewall = (reg, top, seed) => {
    clip(reg, () => {
      const g = C.createLinearGradient(0, reg[0], 0, reg[1]);
      g.addColorStop(0, top ? "rgb(40,38,36)" : "rgb(33,31,30)"); g.addColorStop(0.6, top ? "rgb(32,31,30)" : "rgb(27,26,25)"); g.addColorStop(1, "rgb(20,19,19)");
      C.fillStyle = g; C.fillRect(0, reg[0], W, reg[1] - reg[0]);
      // chalky grey bloom on the sun side (u 0.0 to 0.55, the +Z and +X side) and thin on the rest
      for (let i = 0; i < (top ? 90 : 40); i++) {
        const sun = R() < 0.8;
        const x = (sun ? rr(-0.05, 0.55) : rr(0.55, 0.95)) * W;
        blob(C, x, rr(reg[0], reg[0] + (reg[1] - reg[0]) * (top ? 0.95 : 0.7)), rr(50, 200), rr(12, 46), [138, 134, 124], sun ? rr(0.08, top ? 0.26 : 0.14) : rr(0.02, 0.06));
      }
      for (let i = 0; i < 50; i++) blob(C, R() * W, rr(reg[0], reg[1]), rr(30, 120), rr(8, 30), [6, 6, 6], rr(0.12, 0.32));
      // grey-brown mud and dust low down toward the bead, a lighter worn band at the shoulder
      for (let i = 0; i < 60; i++) blob(C, R() * W, rr(reg[1] - 50, reg[1]), rr(20, 90), rr(8, 24), [88, 76, 60], rr(0.08, top ? 0.2 : 0.3));
      for (let i = 0; i < 50; i++) blob(C, R() * W, rr(reg[0], reg[0] + 26), rr(14, 60), rr(4, 12), [104, 98, 88], rr(0.08, 0.2));
      // faint moulded rings
      for (const pp of [0.12, 0.2, 0.5, 0.56, 0.88]) {
        const y = yOfP(reg, pp);
        H.fillStyle = "rgba(160,160,160,0.55)"; H.fillRect(0, y, W, 1.6);
        C.fillStyle = "rgba(100,92,80,0.14)"; C.fillRect(0, y, W, 1.2);
      }
    });
    specks(reg, 30000, [118, 112, 100], [8, 8, 8], 2);
    ringCracks(reg, top ? 1700 : 1300, 0.08, 0.95);
    clip(reg, () => { for (let i = 0; i < 120; i++) blob(C, R() * W, rr(reg[1] - 22, reg[1]), rr(8, 30), rr(3, 9), [4, 4, 4], rr(0.2, 0.4)); });
    scratches(reg, 90, true);
    streak(reg, 10, [96, 56, 28], 0.22, 2, 5, 14, 40);
  };
  sidewall(REG.top, true, 1);
  sidewall(REG.bot, false, 2);

  // moulded lettering on the upper sidewall: raised ~1 mm, rubber colour, caught dust at the edges
  const letters = (txt, cx, py, hmm, wmm, rad) => {
    const regH = REG.top[1] - REG.top[0] - 4;
    const hpx = hmm * (regH / PTOT);
    const wpx = (wmm / (2 * Math.PI * rad)) * W;
    const y = yOfP(REG.top, py);
    for (const dx of [-W, 0, W]) {
      for (const [ctx, mode] of [[H, "h"], [C, "c"]]) {
        ctx.save(); ctx.translate(cx * W + dx, y); ctx.textAlign = "center"; ctx.textBaseline = "middle";
        ctx.font = `bold ${Math.round(hpx / 0.72)}px "Arial Black", Impact, Arial, sans-serif`;
        const m = ctx.measureText(txt).width; ctx.scale(wpx / m, 1);
        if (mode === "h") { ctx.fillStyle = "rgb(215,215,215)"; ctx.strokeStyle = "rgb(215,215,215)"; ctx.lineWidth = 3; ctx.strokeText(txt, 0, 0); ctx.fillText(txt, 0, 0); }
        else {
          ctx.strokeStyle = "rgba(176,166,148,0.7)"; ctx.lineWidth = 3; ctx.strokeText(txt, 0, 0);
          ctx.fillStyle = "rgba(92,88,80,0.95)"; ctx.fillText(txt, 0, 0);
        }
        ctx.restore();
      }
    }
  };
  const pAt = (r) => pOfRadius(r);
  letters("DURAHAUL", 0.75, pAt(421), 52, 400, 421);
  letters("ALL-POSITION DRIVE", 0.75, pAt(461), 20, 380, 461);
  letters("295/75R22.5", 0.0, pAt(422), 22, 230, 430); // a touch further in, clear of the lug over it
  letters("TUBELESS", 0.5, pAt(430), 18, 150, 430);
  // chip the lettering: patches rubbed away or dusted over
  clip(REG.top, () => { for (let i = 0; i < 40; i++) {
    const x = (R() < 0.5 ? 0.75 + rr(-0.12, 0.12) : R()) * W, y = rr(REG.top[0] + 30, REG.top[0] + 160);
    blob(C, x, y, rr(6, 20), rr(4, 9), [92, 86, 76], rr(0.1, 0.3));
    blob(H, x, y, rr(6, 20), rr(4, 9), [128, 128, 128], 0.7);
  } });

  const bareU = (t) => (0.2778 + 0.5 * t) % 1; // the bare half of the crown: phi 100 to 280 degrees
  /* ---- bare crown (buffed casing): smoother and a little lighter than the sidewall ---- */
  clip(REG.crown, () => {
    C.fillStyle = "rgb(56,50,45)"; C.fillRect(0, REG.crown[0], W, 70);
    for (let i = 0; i < 70; i++) blob(C, R() * W, rr(REG.crown[0], REG.crown[1]), rr(30, 120), rr(8, 30), [128, 112, 92], rr(0.05, 0.16));
    for (let i = 0; i < 40; i++) blob(C, R() * W, rr(REG.crown[0], REG.crown[1]), rr(20, 100), rr(8, 24), [14, 12, 10], rr(0.15, 0.3));
    // glue and torn rubber remnants over the bare half, clustered near the tear edges
    for (let i = 0; i < 50; i++) { const e = R() < 0.5; const x = bareU(e ? rr(0, 0.18) : rr(0.82, 1)) * W; blob(C, x, rr(REG.crown[0], REG.crown[1]), rr(6, 26), rr(5, 14), [8, 8, 8], rr(0.3, 0.7)); }
    // fine buffed rasp lines running round the crown
    for (let i = 0; i < 380; i++) { const y = rr(REG.crown[0], REG.crown[1]), x = R() * W, l = rr(20, 90); C.strokeStyle = rgba([150, 134, 112], 0.12); C.lineWidth = 1; C.beginPath(); C.moveTo(x, y); C.lineTo(x + l, y + rr(-1, 1)); C.stroke(); H.strokeStyle = "rgba(110,110,110,0.35)"; H.beginPath(); H.moveTo(x, y); H.lineTo(x + l, y); H.stroke(); }
    // cord ends: bright wire and fabric ends at the tear edges and scattered where it was buffed thin
    for (let i = 0; i < 90; i++) { const e = R() < 0.4; const x = bareU(e ? rr(0, 1) : (R() < 0.5 ? rr(0, 0.16) : rr(0.84, 1))) * W, y = rr(REG.crown[0] + 6, REG.crown[1] - 6); const l = rr(4, 16); C.fillStyle = rgba(R() < 0.7 ? [168, 160, 146] : [130, 74, 36], rr(0.3, 0.6)); C.fillRect(x, y, l, 1.8); H.fillStyle = "rgba(205,205,205,0.85)"; H.fillRect(x, y, l, 1.8); }
  });
  specks(REG.crown, 9000, [140, 124, 100], [6, 6, 6], 2);
  ringCracks(REG.crown, 50, 0.1, 0.9);
  streak(REG.crown, 40, [100, 62, 32], 0.3, 2, 5, 10, 40);
  scratches(REG.crown, 50, false);

  /* ---- inner bead band ---- */
  clip(REG.inner, () => {
    C.fillStyle = "rgb(21,20,20)"; C.fillRect(0, REG.inner[0], W, 60);
    for (let i = 0; i < 50; i++) blob(C, R() * W, rr(REG.inner[0], REG.inner[1]), rr(20, 90), rr(8, 24), [92, 74, 54], rr(0.06, 0.18));
    for (let i = 0; i < 30; i++) blob(C, R() * W, rr(REG.inner[0], REG.inner[1]), rr(20, 70), rr(6, 20), [100, 58, 30], rr(0.05, 0.14));
  });
  specks(REG.inner, 5000, [100, 90, 76], [5, 5, 5], 3);
  ringCracks(REG.inner, 420, 0.05, 0.95);
  scratches(REG.inner, 60, false);

  /* ---- retread cap: lugs along u ---- */
  const U = (sig) => ((sig + 0.4) / (SIG_END + 0.6)) * W;
  const hole = (reg) => reg;
  const cap = REG.capTop;
  clip(cap, () => {
    C.fillStyle = "rgb(27,26,25)"; C.fillRect(0, cap[0], W, cap[1] - cap[0]);
    for (let i = 0; i < 40; i++) blob(C, R() * W, rr(cap[0], cap[1]), rr(30, 100), rr(14, 40), [10, 10, 10], rr(0.2, 0.4));
    for (let k = 0; k < 10; k++) {
      const x0 = U(k), xT = U(k + PH[1]), xG0 = U(k + PH[2]), xG1 = U(k + PH[3]), x1 = U(k + 1);
      // lug top: worn lighter and smoother, bald patches on the worn ones
      const wear = LUG_WEAR[k];
      for (let i = 0; i < 22; i++) blob(C, rr(x0, xT), rr(cap[0], cap[1]), rr(8, 26), rr(14, 40), [wear > 4 ? 78 : 58, wear > 4 ? 72 : 54, wear > 4 ? 64 : 48], rr(0.1, 0.22));
      // mud packed in the groove, lapping up the ramps
      const muddy = [1, 4, 6, 7].includes(k);
      C.fillStyle = muddy ? "rgb(70,63,54)" : "rgb(9,9,9)"; C.fillRect(xG0 + 2, cap[0], xG1 - xG0 - 4, cap[1] - cap[0]);
      if (muddy) for (let i = 0; i < 70; i++) blob(C, rr(xG0 - 4, xG1 + 4), rr(cap[0], cap[1]), rr(4, 12), rr(8, 24), R() < 0.6 ? [92, 82, 68] : [40, 34, 28], rr(0.3, 0.6));
      else for (let i = 0; i < 14; i++) blob(C, rr(xG0, xG1), rr(cap[0], cap[1]), rr(3, 9), rr(6, 18), [84, 74, 60], rr(0.15, 0.3));
      // ramps darker, in shade
      C.fillStyle = "rgba(6,6,6,0.4)"; C.fillRect(xT, cap[0], xG0 - xT, cap[1] - cap[0]); C.fillRect(xG1, cap[0], x1 - xG1, cap[1] - cap[0]);
      // dust in the groove edges
      for (let i = 0; i < 10; i++) blob(C, rr(xG0 - 6, xG1 + 6), rr(cap[0], cap[1]), rr(4, 10), rr(5, 16), [132, 120, 100], rr(0.08, 0.18));
      // height: mud sits about flush with the ramp foot, lug top high
      H.fillStyle = "rgb(150,150,150)"; H.fillRect(x0, cap[0], xT - x0, cap[1] - cap[0]);
      H.fillStyle = muddy ? "rgb(112,112,112)" : "rgb(58,58,58)"; H.fillRect(xG0, cap[0], xG1 - xG0, cap[1] - cap[0]);
      const gr = H.createLinearGradient(xT, 0, xG0, 0); gr.addColorStop(0, "rgb(150,150,150)"); gr.addColorStop(1, muddy ? "rgb(112,112,112)" : "rgb(58,58,58)");
      H.fillStyle = gr; H.fillRect(xT, cap[0], xG0 - xT, cap[1] - cap[0]);
      const gu = H.createLinearGradient(xG1, 0, x1, 0); gu.addColorStop(0, muddy ? "rgb(112,112,112)" : "rgb(58,58,58)"); gu.addColorStop(1, "rgb(150,150,150)");
      H.fillStyle = gu; H.fillRect(xG1, cap[0], x1 - xG1, cap[1] - cap[0]);
      // sipes: thin diagonal cuts across the lug top, fewer where worn bald
      const nsipe = wear > 5 ? 2 : 5;
      for (let i = 0; i < nsipe; i++) {
        const y = cap[0] + 14 + (i + R() * 0.6) * ((cap[1] - cap[0] - 28) / nsipe);
        for (const [ctx, st, lw] of [[H, "rgb(60,60,60)", 1.6], [C, "rgba(5,5,5,0.85)", 1.3]]) {
          ctx.strokeStyle = st; ctx.lineWidth = lw; ctx.beginPath(); ctx.moveTo(x0 + 3, y); ctx.lineTo(xT - 3, y + rr(-9, 9)); ctx.stroke();
        }
      }
      // dust and crazing in the groove mud: dry cracks
      for (let i = 0; i < 6; i++) {
        let x = rr(xG0, xG1), y = rr(cap[0], cap[1]);
        C.strokeStyle = "rgba(30,22,14,0.7)"; C.lineWidth = 1; C.beginPath(); C.moveTo(x, y);
        for (let s = 0; s < 6; s++) { x += rr(-4, 4); y += rr(2, 7); C.lineTo(x, y); } C.stroke();
      }
    }
    // centre groove running round (sunk) and shoulder notches, over lug tops only
    const yc = (cap[0] + cap[1]) / 2;
    for (let k = 0; k < 10; k++) {
      const x0 = U(k), xT = U(k + PH[1]);
      H.fillStyle = "rgb(62,62,62)"; H.fillRect(x0, yc - 5, xT - x0, 10);
      C.fillStyle = "rgba(4,4,4,0.82)"; C.fillRect(x0, yc - 5, xT - x0, 10);
      C.fillStyle = "rgba(96,80,60,0.35)"; C.fillRect(x0, yc + 2, xT - x0, 3);
    }
    // sun-chalk, wear scuffs, and scratches over everything
    for (let i = 0; i < 60; i++) blob(C, R() * W, rr(cap[0], cap[1]), rr(20, 80), rr(10, 30), [122, 112, 96], rr(0.08, 0.2));
  });
  specks(cap, 24000, [118, 108, 92], [6, 6, 6], 3);
  cracks(cap, 260, 10, 50, 0.3);
  scratches(cap, 150, false);
  streak(cap, 30, [100, 62, 30], 0.25, 2, 5, 10, 40);

  /* ---- cap edge walls ---- */
  const ed = REG.capEdge;
  clip(ed, () => {
    C.fillStyle = "rgb(30,29,28)"; C.fillRect(0, ed[0], W, ed[1] - ed[0]);
    for (let i = 0; i < 40; i++) blob(C, R() * W, rr(ed[0], ed[1]), rr(20, 80), rr(6, 16), [110, 100, 86], rr(0.06, 0.16));
    for (let k = 0; k < 10; k++) {
      const xG0 = U(k + PH[2]) - 4, xG1 = U(k + PH[3]) + 4;
      if (![1, 4, 6, 7].includes(k)) continue;
      C.fillStyle = "rgb(76,68,58)"; C.fillRect(xG0, ed[1] - 14, xG1 - xG0, 14);
      H.fillStyle = "rgb(110,110,110)"; H.fillRect(xG0, ed[1] - 14, xG1 - xG0, 14);
    }
    for (let i = 0; i < 90; i++) blob(C, R() * W, rr(ed[1] - 14, ed[1]), rr(10, 40), rr(4, 10), [90, 72, 52], rr(0.15, 0.35));
  });
  specks(ed, 4000, [110, 100, 86], [6, 6, 6], 2);
  cracks(ed, 60, 10, 40);

  /* ---- cap underside: raw, dried rubber with fabric/cord imprint, torn plies and a rust-brown stain from the belt ---- */
  const un = REG.capUnder;
  clip(un, () => {
    C.fillStyle = "rgb(46,40,35)"; C.fillRect(0, un[0], W, un[1] - un[0]);
    for (let i = 0; i < 90; i++) blob(C, R() * W, rr(un[0], un[1]), rr(30, 120), rr(10, 30), R() < 0.5 ? [96, 84, 68] : [8, 8, 8], rr(0.15, 0.4));
    for (let y = un[0] + 3; y < un[1]; y += rr(3, 5)) { H.strokeStyle = "rgba(190,190,190,0.5)"; H.lineWidth = 1.4; H.beginPath(); H.moveTo(0, y); H.lineTo(W, y); H.stroke(); C.strokeStyle = "rgba(10,8,6,0.35)"; C.beginPath(); C.moveTo(0, y); C.lineTo(W, y); C.stroke(); }
    for (let i = 0; i < 40; i++) { const x = R() * W, w = rr(20, 90); C.fillStyle = rgba([128, 112, 90], rr(0.1, 0.25)); C.fillRect(x, un[0], w, un[1] - un[0]); }
    for (let i = 0; i < 60; i++) blob(C, R() * W, rr(un[0], un[1]), rr(14, 60), rr(8, 24), [112, 66, 32], rr(0.12, 0.3));
    for (let i = 0; i < 40; i++) blob(C, R() * W, rr(un[0], un[1]), rr(10, 40), rr(8, 24), [150, 136, 112], rr(0.08, 0.2));
  });
  specks(un, 9000, [150, 134, 108], [6, 6, 6], 3);
  cracks(un, 80, 14, 60);
  scratches(un, 40, false);

  /* ---- end faces: black cut rubber with cords ---- */
  const en = REG.end;
  clip(en, () => {
    C.fillStyle = "rgb(22,21,20)"; C.fillRect(0, en[0], W, en[1] - en[0]);
    for (let i = 0; i < 900; i++) {
      const x = R() * W, y = rr(en[0] + 3, en[1] - 3), r = rr(1.2, 3);
      C.fillStyle = R() < 0.6 ? rgba([160,150,136], rr(0.4, 0.85)) : rgba([124, 70, 32], rr(0.4, 0.85));
      C.beginPath(); C.arc(x, y, r, 0, 7); C.fill();
      H.fillStyle = "rgba(210,210,210,0.85)"; H.beginPath(); H.arc(x, y, r, 0, 7); H.fill();
    }
    for (let i = 0; i < 40; i++) blob(C, R() * W, rr(en[0], en[1]), rr(30, 120), rr(6, 14), [70, 64, 56], rr(0.2, 0.45));
    for (let i = 0; i < 25; i++) blob(C, R() * W, rr(en[0], en[1]), rr(20, 90), rr(6, 14), [110, 64, 30], rr(0.2, 0.4));
    for (let i = 0; i < 30; i++) blob(C, R() * W, rr(en[0], en[1]), rr(14, 40), rr(8, 18), [100, 90, 76], rr(0.08, 0.2));
  });

  return { col, hgt };
}

function normalFromHeight(hgt) {
  const ctx = hgt.getContext("2d");
  const src = ctx.getImageData(0, 0, W, W).data;
  const out = document.createElement("canvas"); out.width = W; out.height = W;
  const oc = out.getContext("2d");
  const img = oc.createImageData(W, W);
  const hAt = (x, y) => src[((Math.min(W - 1, Math.max(0, y)) * W) + ((x + W) % W)) * 4];
  const k = 3.2 / 255;
  for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) {
    const dx = (hAt(x + 1, y) - hAt(x - 1, y)) * k;
    const dy = (hAt(x, y + 1) - hAt(x, y - 1)) * k;
    let nx = -dx, ny = dy, nz = 1;
    const l = Math.hypot(nx, ny, nz); nx /= l; ny /= l; nz /= l;
    const i = (y * W + x) * 4;
    img.data[i] = (nx * 0.5 + 0.5) * 255; img.data[i + 1] = (ny * 0.5 + 0.5) * 255; img.data[i + 2] = (nz * 0.5 + 0.5) * 255; img.data[i + 3] = 255;
  }
  oc.putImageData(img, 0, 0);
  return out;
}

export default function make(step) {
  if (step === "under") return null;
  const { col, hgt } = paint();
  const map = new THREE.CanvasTexture(col);
  map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4;
  map.wrapS = THREE.RepeatWrapping;
  const nmap = new THREE.CanvasTexture(normalFromHeight(hgt));
  nmap.colorSpace = THREE.NoColorSpace; nmap.anisotropy = 4;
  nmap.wrapS = THREE.RepeatWrapping;
  const mat = new THREE.MeshStandardMaterial({ map, normalMap: nmap, normalScale: new THREE.Vector2(1, 1), roughness: 0.95, metalness: 0 });

  const g = new THREE.Group();
  g.name = "truck tire";
  const casing = new THREE.Mesh(buildCasing(), mat); casing.name = "casing";
  const crown = new THREE.Mesh(buildCrown(), mat); crown.name = "crown";
  const cap = new THREE.Mesh(buildCap(), mat); cap.name = "retread cap";
  g.add(casing, crown, cap);
  return g;
}
