import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

/* A builder's skip: an open steel box, ends sloping out from a short floor,
   four vertical pressed ribs down each long side, two on each end, a rolled rim,
   four chain lugs at the end corners. One lofted shell (outside, rim, inside). */

const S = 270, SIZE = 2048;          // texture scale px per metre
const FY = 0.06, WT = 1.15, RT = 1.22; // floor, wall top, rim top
const T = 0.008, CH = 0.05;
const lerp = (a, b, t) => a + (b - a) * t;
const tt = (y) => (Math.min(y, WT) - FY) / (WT - FY);
const HL = (y) => lerp(1.30, 1.79, tt(y));
const HW = (y) => lerp(0.72, 0.80, tt(y));
const LRIBS = [-1.1, -0.4, 0.4, 1.1], ERIBS = [-0.28, 0.28];
const RIB_B = 0.12, RIB_T = 0.065, RIB_A = 0.07;

function wallDef(w, y, amp) {
  const long = w === 0 || w === 2;
  const U = (long ? HL(y) : HW(y)) - CH;
  const pts = [{ u: -U, a: 0, keep: true }];
  for (const c of long ? LRIBS : ERIBS) {
    pts.push({ u: c - RIB_B, a: 0, keep: true }, { u: c - RIB_T, a: RIB_A * amp, keep: false },
      { u: c + RIB_T, a: RIB_A * amp, keep: false }, { u: c + RIB_B, a: 0, keep: false });
  }
  pts.push({ u: U, a: 0, keep: true });
  return pts;
}
function wpos(w, u, a, y) {
  const hl = HL(y), hw = HW(y);
  if (w === 0) return new THREE.Vector3(u, y, hw + a);
  if (w === 1) return new THREE.Vector3(hl + a, y, -u);
  if (w === 2) return new THREE.Vector3(-u, y, -(hw + a));
  return new THREE.Vector3(-(hl + a), y, u);
}

// dents: centre, radius, direction, depth (metres)
const DENTS = [
  { c: [-0.75, 0.55, 0.85], r: 0.55, d: [0, 0, -1], a: 0.12 },
  { c: [0.55, 0.78, -0.82], r: 0.60, d: [0, 0.1, 1], a: 0.19 },
  { c: [1.82, 1.12, 0.70], r: 0.55, d: [-0.7, -0.4, -0.5], a: 0.26 },   // crushed corner
  { c: [-1.80, 1.15, -0.15], r: 0.60, d: [1, -0.1, 0], a: 0.16 },       // bowed end rim
  { c: [0.95, 1.20, 0.85], r: 0.42, d: [0, -0.5, -1], a: 0.12 },        // slumped rim
  { c: [1.55, 0.35, -0.45], r: 0.45, d: [-1, 0, 0.1], a: 0.10 },
  { c: [-1.5, 0.45, 0.8], r: 0.4, d: [0.3, 0, -1], a: 0.08 },
];
function dent(p) {
  for (const k of DENTS) {
    const dx = p.x - k.c[0], dy = p.y - k.c[1], dz = p.z - k.c[2];
    const f = Math.exp(-(dx * dx + dy * dy + dz * dz) / (k.r * k.r)) * k.a;
    const l = Math.hypot(...k.d);
    p.x += k.d[0] / l * f; p.y += k.d[1] / l * f; p.z += k.d[2] / l * f;
  }
  return p;
}

// texture regions
const REG = {
  o: [{ x0: 0, y0: 0, w: 1000, h: 344, cx: 500 }, { x0: 0, y0: 688, w: 490, h: 344, cx: 245 },
      { x0: 1024, y0: 0, w: 1000, h: 344, cx: 1524 }, { x0: 500, y0: 688, w: 490, h: 344, cx: 745 }],
  i: [{ x0: 0, y0: 344, w: 1000, h: 344, cx: 500 }, { x0: 1000, y0: 688, w: 490, h: 344, cx: 1245 },
      { x0: 1024, y0: 344, w: 1000, h: 344, cx: 1524 }, { x0: 1500, y0: 688, w: 490, h: 344, cx: 1745 }],
  rt: [{ x0: 0, y0: 1470, w: 1000, h: 20, cx: 500 }, { x0: 0, y0: 1500, w: 490, h: 20, cx: 245 },
       { x0: 1024, y0: 1470, w: 1000, h: 20, cx: 1524 }, { x0: 500, y0: 1500, w: 490, h: 20, cx: 745 }],
  ft: { x0: 0, y0: 1032, w: 740, h: 420, cx: 370, cy: 1242 },
  fu: { x0: 760, y0: 1032, w: 740, h: 420, cx: 1130, cy: 1242 },
  lug: { x0: 1520, y0: 1032, w: 200, h: 200 },
};

function buildShell() {
  const V = []; // {p, r, n?, tv?}
  const F = []; // {a,b,c,k}
  const addV = (p, r, extra) => { V.push(Object.assign({ p: p.clone(), r: r.clone() }, extra)); return V.length - 1; };

  function ring(y, amp, type, off = 0, tv = 0) {
    const idx = [], map = [];
    let kept = -1;
    for (let w = 0; w < 4; w++) {
      for (const q of wallDef(w, y, amp)) {
        if (type === "B" && !q.keep) continue;
        const a = type === "A" ? q.a : off;
        const rest = wpos(w, q.u, a, y);
        idx.push(addV(dent(rest.clone()), rest, { tv }));
        if (type === "A") { if (q.keep) kept++; map.push(kept); }
      }
    }
    return { idx, A: type === "A", map };
  }
  function strip(L, U, k) {
    const nl = L.idx.length, nu = U.idx.length;
    const tri = (a, b, c) => F.push({ a, b, c, k });
    if (nl === nu && L.A === U.A) {
      for (let i = 0; i < nl; i++) {
        const j = (i + 1) % nl;
        tri(L.idx[i], L.idx[j], U.idx[j]); tri(L.idx[i], U.idx[j], U.idx[i]);
      }
    } else if (L.A) { // L has the ribs, U plain
      const nb = U.idx.length;
      for (let i = 0; i < nl; i++) {
        const i1 = (i + 1) % nl, j0 = L.map[i], j1 = L.map[i1] % nb;
        if (j0 === j1) tri(L.idx[i], L.idx[i1], U.idx[j0]);
        else { tri(L.idx[i], L.idx[i1], U.idx[j1]); tri(L.idx[i], U.idx[j1], U.idx[j0]); }
      }
    } else { // U has the ribs
      const nb = L.idx.length;
      for (let i = 0; i < nu; i++) {
        const i1 = (i + 1) % nu, j0 = U.map[i], j1 = U.map[i1] % nb;
        if (j0 === j1) tri(L.idx[j0], U.idx[i1], U.idx[i]);
        else { tri(L.idx[j0], L.idx[j1], U.idx[i1]); tri(L.idx[j0], U.idx[i1], U.idx[i]); }
      }
    }
  }
  function normals() {
    const N = V.map(() => new THREE.Vector3());
    const e1 = new THREE.Vector3(), e2 = new THREE.Vector3();
    for (const f of F) {
      e1.subVectors(V[f.b].p, V[f.a].p); e2.subVectors(V[f.c].p, V[f.a].p); e1.cross(e2);
      N[f.a].add(e1); N[f.b].add(e1); N[f.c].add(e1);
    }
    return N;
  }

  const R = [ring(FY, 0, "B"), ring(0.32, 1, "A"), ring(0.70, 1, "A"), ring(1.02, 0.55, "A"), ring(WT, 0, "B")];
  const R5 = ring(1.19, 0, "B", 0.04), R6 = ring(RT, 0, "B", 0.022, 0), R7 = ring(RT, 0, "B", -0.014, 1);
  const path = [...R, R5];
  for (let i = 0; i < path.length - 1; i++) strip(path[i], path[i + 1], "o");
  const N0 = normals();
  strip(R5, R6, "o"); strip(R6, R7, "rt");
  // inside: the same sheet offset inward
  const I = R.map((rg) => {
    const idx = rg.idx.map((vi) => {
      const n = N0[vi].clone().normalize();
      const p = V[vi].p.clone().addScaledVector(n, -T);
      return addV(p, V[vi].r);
    });
    return { idx, A: rg.A, map: rg.map };
  });
  const chain = [R7, I[4], I[3], I[2], I[1], I[0]];
  strip(chain[0], chain[1], "i");
  for (let i = 1; i < chain.length - 1; i++) strip(chain[i], chain[i + 1], "i");
  const N = normals();

  // floors: own vertices, hard edge
  const fan = (rg, up) => {
    const c = new THREE.Vector3();
    rg.idx.forEach((vi) => c.add(V[vi].p)); c.divideScalar(rg.idx.length);
    const n = [0, up ? 1 : -1, 0];
    const ci = addV(c, c, { n, floor: up ? "ft" : "fu" });
    const ids = rg.idx.map((vi) => addV(V[vi].p, V[vi].p, { n, floor: up ? "ft" : "fu" }));
    for (let i = 0; i < ids.length; i++) {
      const j = (i + 1) % ids.length;
      if (up) F.push({ a: ci, b: ids[i], c: ids[j], k: "f" }); else F.push({ a: ci, b: ids[j], c: ids[i], k: "f" });
    }
  };
  fan(I[0], true); fan(R[0], false);

  // geometry, one vertex set per triangle corner
  const pos = [], nor = [], uv = [];
  const c3 = new THREE.Vector3();
  for (const f of F) {
    const vs = [V[f.a], V[f.b], V[f.c]], ids = [f.a, f.b, f.c];
    c3.set(0, 0, 0); vs.forEach((v) => c3.add(v.r)); c3.divideScalar(3);
    const fx = Math.abs(c3.x) / 1.7, fz = Math.abs(c3.z) / 0.78;
    const wall = fz >= fx ? (c3.z > 0 ? 0 : 2) : (c3.x > 0 ? 1 : 3);
    vs.forEach((v, q) => {
      pos.push(v.p.x, v.p.y, v.p.z);
      const n = v.n ? new THREE.Vector3(...v.n) : N[ids[q]].clone().normalize();
      nor.push(n.x, n.y, n.z);
      let px, py;
      if (f.k === "f") { const R_ = REG[v.floor]; px = R_.cx + v.r.x * S; py = R_.cy + v.r.z * S; }
      else {
        const u = [v.r.x, -v.r.z, -v.r.x, v.r.z][wall];
        const R_ = REG[f.k][wall];
        px = R_.cx + u * S;
        py = f.k === "rt" ? R_.y0 + 2 + v.tv * 12 : R_.y0 + (1.24 - v.r.y) * S;
      }
      uv.push(px / SIZE, 1 - py / SIZE);
    });
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  return g;
}

function lugGeo(side, zc, bent) {
  const yl = 0.88, yh = 1.13;
  const xi0 = HL(yl) - 0.05, xi1 = HL(yh) - 0.05, xo = HL(1.0) + 0.12;
  const sh = new THREE.Shape();
  sh.moveTo(xi0, yl); sh.lineTo(xo - 0.05, yl); sh.lineTo(xo, yl + 0.05); sh.lineTo(xo, yh - 0.05);
  sh.lineTo(xo - 0.05, yh); sh.lineTo(xi1, yh); sh.lineTo(xi0, yl);
  const hole = new THREE.Path(); const hx = xo - 0.07, hy = 1.0;
  for (let i = 0; i < 6; i++) { const a = -i / 6 * Math.PI * 2; const x = hx + Math.cos(a) * 0.03, y = hy + Math.sin(a) * 0.03; i ? hole.lineTo(x, y) : hole.moveTo(x, y); }
  hole.closePath(); sh.holes.push(hole);
  const g = new THREE.ExtrudeGeometry(sh, { depth: 0.04, bevelEnabled: false });
  g.translate(0, 0, -0.02);
  const p = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setXY(i, (REG.lug.x0 + (p.getX(i) - xi0 + 0.1) * S) / SIZE, 1 - (REG.lug.y0 + (1.25 - p.getY(i)) * S) / SIZE);
  if (bent) { g.translate(-xi0, -0.9, 0); g.rotateZ(-0.5); g.translate(xi0, 0.9, 0); }
  g.translate(0, 0, zc);
  if (side < 0) g.rotateY(Math.PI);
  return g;
}
function skidGeo(z) {
  const g = new THREE.BoxGeometry(2.56, 0.065, 0.1).toNonIndexed();
  g.translate(0, 0.0325, z);
  const p = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setXY(i, (REG.fu.cx + p.getX(i) * S) / SIZE, 1 - (REG.fu.cy + p.getZ(i) * S) / SIZE);
  return g;
}

/* ------------------------------ texture ------------------------------ */
function paint() {
  const cv = document.createElement("canvas"); cv.width = cv.height = SIZE;
  const g = cv.getContext("2d");
  let seed = 90210;
  const rnd = () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const rr = (a, b) => a + (b - a) * rnd();
  const gs = () => rnd() + rnd() + rnd() + rnd() - 2;
  const pick = (a) => a[Math.floor(rnd() * a.length)];
  const dab = (x, y, r, c, a) => { g.globalAlpha = a; g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 6.2832); g.fill(); };
  const px = (x, y, s, c, a) => { g.globalAlpha = a; g.fillStyle = c; g.fillRect(x, y, s, s); };
  const line = (x, y, len, ang, c, a, w = 1) => { g.globalAlpha = a; g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len); g.stroke(); };
  const blot = (x, y, r, c, a) => { const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, c); gr.addColorStop(1, "rgba(0,0,0,0)"); g.globalAlpha = a; g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r); };
  const streak = (x, y, len, w, c, a0) => {
    let xx = x;
    for (let s = 0; s < len; s += 3) { const k = 1 - s / len; xx += gs() * 0.5; g.globalAlpha = a0 * k * k + 0.01; g.fillStyle = c; g.fillRect(xx - w * (0.4 + 0.6 * k) / 2, y + s, w * (0.4 + 0.6 * k), 3); }
  };
  const RUST = ["#3a1c0d", "#4b2611", "#5d3017", "#6d3a1c", "#7a4421", "#4a2a18"];
  const FLECK = ["#a9531d", "#c06824", "#8f4519"];
  const rustPatch = (cx, cy, sd, n, sx = 1) => {
    for (let i = 0; i < n; i++) dab(cx + gs() * sd * 1.7 * sx, cy + gs() * sd * 1.5, rr(1.5, 4), "#855026", 0.16);
    for (let i = 0; i < n; i++) dab(cx + gs() * sd * sx, cy + gs() * sd, rr(1.5, 4.5), pick(RUST), rr(0.2, 0.4));
    for (let i = 0; i < n * 0.6; i++) dab(cx + gs() * sd * 0.5 * sx, cy + gs() * sd * 0.5, rr(1, 3), "#2e160a", rr(0.25, 0.5));
    for (let i = 0; i < n * 0.12; i++) px(cx + gs() * sd * sx, cy + gs() * sd, rr(1, 3), pick(FLECK), rr(0.4, 0.8));
  };
  const chip = (x, y, r, bare) => {
    const asp = rr(1, 2.4), ang = rr(0, 6.28), n = 7 + Math.floor(rnd() * 5), ca = Math.cos(ang), sa = Math.sin(ang);
    const rad = []; for (let i = 0; i < n; i++) rad.push(0.5 + 0.7 * rnd());
    const shape = (sc) => {
      g.beginPath();
      for (let i = 0; i < n; i++) {
        const a = i / n * 6.2832, ex = Math.cos(a) * r * sc * rad[i] * asp, ey = Math.sin(a) * r * sc * rad[i];
        const X = x + ex * ca - ey * sa, Y = y + ex * sa + ey * ca; i ? g.lineTo(X, Y) : g.moveTo(X, Y);
      }
      g.closePath(); g.fill();
    };
    if (y < Math.random() * 0 + 1e9 && !bare) { g.globalAlpha = 0.26; g.fillStyle = "#e6d38c"; shape(1 + 1.1 / r); }
    g.globalAlpha = 0.9; g.fillStyle = bare ? "#4a403a" : pick(RUST); shape(1);
    g.globalAlpha = 0.3; g.fillStyle = "#24100a"; shape(0.5);
    for (let i = 0; i < 3; i++) { if (rnd() < 0.5) px(x + gs() * r, y + gs() * r, rr(1, 2), pick(FLECK), 0.8); }
  };

  g.fillStyle = "#3d2a17"; g.fillRect(0, 0, SIZE, SIZE);

  const edgeU = (spec, y) => (spec.ends ? HW(y) : HL(y)) - CH;

  function panel(R, spec) {
    const inner = spec.kind === "i";
    const X = (u) => R.cx + u * S, Y = (y) => R.y0 + (1.24 - y) * S;
    const W = R.w, x0 = R.x0, y0 = R.y0;
    g.save(); g.beginPath(); g.rect(x0, y0, W, R.h); g.clip();
    // 1 base colour, faded
    const gr = g.createLinearGradient(0, Y(1.22), 0, Y(0.04));
    if (!inner) { gr.addColorStop(0, "#e8b92a"); gr.addColorStop(0.45, "#d6a21c"); gr.addColorStop(1, "#946a17"); }
    else { gr.addColorStop(0, "#9a7424"); gr.addColorStop(0.5, "#6e4f1c"); gr.addColorStop(1, "#3a2812"); }
    g.globalAlpha = 1; g.fillStyle = gr; g.fillRect(x0, y0, W, R.h);
    for (let i = 0; i < 80; i++) {
      const x = rr(x0, x0 + W), y = rr(y0, y0 + R.h);
      const c = pick(inner ? ["#a58b3a", "#3a2a12", "#5a4a20", "#6a3f1c"] : ["#f0d97c", "#f0d97c", "#7d5a12", "#4a3a22", "#a17d1c"]);
      blot(x, y, rr(25, 110), c, rr(0.1, 0.28));
    }
    // 2 print: ghost name, number, hazard stripes
    if (!inner) {
      if (spec.ends) {
        g.save(); g.beginPath(); g.rect(X(-0.66), Y(1.1), X(0.66) - X(-0.66), (1.1 - 0.88) * S); g.clip();
        g.globalAlpha = 0.9; g.fillStyle = "#d8d0b8"; g.fillRect(X(-0.7), Y(1.1), 2 * 0.7 * S, 0.22 * S);
        g.fillStyle = "#b03a28";
        for (let k = -20; k < 30; k++) { const bx = X(-0.7) + k * 30; g.beginPath(); g.moveTo(bx, Y(0.88)); g.lineTo(bx + 15, Y(0.88)); g.lineTo(bx + 15 + 60, Y(1.1)); g.lineTo(bx + 60, Y(1.1)); g.fill(); }
        g.restore();
        g.globalAlpha = 0.55; g.fillStyle = "#2a2a28"; g.font = "bold 40px Arial"; g.textAlign = "center";
        g.fillText("No. 2417", X(0), Y(0.55));
      } else if (spec.front) {
        g.globalAlpha = 0.45; g.fillStyle = "#2c2a26"; g.font = "bold 62px Arial"; g.textAlign = "center";
        g.fillText("KESTREL SKIP HIRE", X(0), Y(0.76));
        g.font = "bold 28px Arial"; g.globalAlpha = 0.5; g.fillText("TEL 0555 014 227   No. 2417", X(0), Y(0.60));
        g.globalAlpha = 0.5; g.fillStyle = "#b03a28"; g.fillRect(X(-1.2), Y(0.95), 2.4 * S, 10);
      } else {
        g.globalAlpha = 0.55; g.fillStyle = "#2c2a26"; g.font = "bold 70px Arial"; g.textAlign = "center";
        g.fillText("No. 2417", X(-0.5), Y(0.72));
        g.font = "bold 34px Arial"; g.fillText("MAX LOAD 6 t", X(0.7), Y(0.40));
        // spray tag
        g.strokeStyle = "#16161a"; g.lineWidth = 7; g.globalAlpha = 0.55; g.lineCap = "round";
        g.beginPath(); g.moveTo(X(0.35), Y(0.9)); g.bezierCurveTo(X(0.5), Y(0.5), X(0.6), Y(1.0), X(0.75), Y(0.6)); g.bezierCurveTo(X(0.9), Y(0.85), X(1.0), Y(0.55), X(1.2), Y(0.8)); g.stroke();
        g.lineWidth = 4; g.beginPath(); g.moveTo(X(0.3), Y(0.62)); g.lineTo(X(1.25), Y(0.58)); g.stroke();
      }
      // faded off
      for (let i = 0; i < 70; i++) blot(rr(x0, x0 + W), rr(Y(1.0), Y(0.3)), rr(30, 80), "#d9b032", rr(0.25, 0.4));
      for (let i = 0; i < 1600; i++) dab(rr(x0 + 40, x0 + W - 40), rr(Y(1.05), Y(0.3)), rr(1.2, 3.5), pick(["#d6ab2a", "#c99a1d", "#e0bb44"]), rr(0.3, 0.6));
    }
    // 3 fine grain
    const area = W * R.h, ng = Math.floor(area / 38);
    for (let i = 0; i < ng; i++) px(rr(x0, x0 + W), rr(y0, y0 + R.h), rr(1, 4), rnd() < 0.5 ? "#fff3c0" : "#000000", rr(0.05, 0.2));
    // rain streaks from the top
    for (let i = 0; i < 160; i++) streak(rr(x0, x0 + W), rr(Y(1.2), Y(0.7)), rr(40, 220), rr(1, 3.5), inner ? "#caa95a" : "#3a2a14", rr(0.05, 0.14));
    // 4 grime low, in the rib grooves
    const gg = g.createLinearGradient(0, Y(0.6), 0, Y(0.05));
    gg.addColorStop(0, "rgba(30,20,10,0)"); gg.addColorStop(1, inner ? "rgba(15,10,5,0.75)" : "rgba(52,30,12,0.6)");
    g.globalAlpha = 1; g.fillStyle = gg; g.fillRect(x0, Y(0.6), W, Y(0.0) - Y(0.6));
    for (let i = 0; i < 60; i++) blot(rr(x0, x0 + W), rr(Y(0.5), Y(0.06)), rr(15, 55), "#241709", rr(0.12, 0.3));
    for (const c of spec.ends ? ERIBS : LRIBS) {
      for (const sgn of [-1, 1]) {
        const sh = g.createLinearGradient(X(c + sgn * 0.09), 0, X(c + sgn * 0.19), 0);
        sh.addColorStop(0, "rgba(20,12,4,0.4)"); sh.addColorStop(1, "rgba(20,12,4,0)");
        g.globalAlpha = 1; g.fillStyle = sh; g.fillRect(Math.min(X(c + sgn * 0.09), X(c + sgn * 0.19)), Y(1.12), 0.1 * S, (1.12 - 0.12) * S);
        g.globalAlpha = 0.3; g.fillStyle = "#12090a"; g.fillRect(X(c + sgn * 0.115) - 1.5, Y(1.05), 3, (1.05 - 0.2) * S);
        g.globalAlpha = 0.22; g.fillStyle = inner ? "#c9b070" : "#fbe48c"; g.fillRect(X(c - sgn * 0.05) - 2, Y(1.0), 4, 0.7 * S);
        for (let i = 0; i < 40; i++) dab(X(c + sgn * 0.1) + gs() * 3, rr(Y(0.5), Y(0.08)), rr(1.5, 5), "#1a1006", rr(0.1, 0.3));
      }
    }
    // 5 worn edges: rust at foot, top rim, corner chamfers, rib crests
    const foot = inner ? 1.0 : 1.0;
    for (let x = x0; x < x0 + W; x += 7) {
      const d = 0.07 + 0.12 * Math.abs(gs()) + (rnd() < 0.1 ? 0.12 : 0);
      rustPatch(x, Y(0.06 + d * 0.5), 6 + d * 45, 12);
      rustPatch(x, Y(0.06 + rr(0, 0.05)), 7, 9, 1.5);
      if (rnd() < 0.5) streak(x, Y(0.06 + d), rr(20, 70), rr(3, 6), "#4b2611", 0.45);
    }
    for (let x = x0; x < x0 + W; x += 7) {
      const d = 0.04 + 0.07 * Math.abs(gs());
      rustPatch(x, Y(1.16 - d * 0.5), 5 + d * 35, 10, 1.4);
      if (rnd() < 0.5) rustPatch(x, Y(1.19 + rr(0, 0.02)), 4, 4, 1.5);
    }
    for (const s of [-1, 1]) {
      for (let y = 0.08; y < 1.2; y += 0.014) {
        if (rnd() < 0.15) continue;
        const e = edgeU(spec, y), wd = rr(0.015, 0.06) * S;
        const bx = X(s * (e - 0.005));
        rustPatch(bx - s * wd * 0.5, Y(y), wd * 0.5 + 2, 3);
        if (rnd() < 0.5) dab(bx - s * rr(0, wd), Y(y), rr(1, 2.5), "#6b645e", 0.7);
      }
    }
    for (const c of spec.ends ? ERIBS : LRIBS) for (const sgn of [-1, 1]) {
      for (let y = 0.34; y < 1.0; y += 0.02) if (rnd() < 0.8) {
        const cxp = X(c + sgn * RIB_T) - sgn * rr(0, 3);
        rustPatch(cxp, Y(y), rr(2.5, 5), 5); if (rnd() < 0.3) dab(cxp, Y(y), 1.5, "#7b746c", 0.7);
      }
    }
    // chips: few and small in the open panel, thick where it was struck: rim, foot, chamfers, rib edges, dents, lugs
    const smallChip = (x, y) => chip(x, y, rr(1.0, 3.2) * (rnd() < 0.05 ? 1.8 : 1), rnd() < 0.08);
    for (let i = 0; i < 110; i++) smallChip(rr(x0 + 10, x0 + W - 10), Y(0.1 + Math.pow(rnd(), 1.8) * 1.0));
    for (let i = 0; i < 260; i++) smallChip(rr(x0 + 6, x0 + W - 6), Y(1.17 - Math.pow(rnd(), 2.2) * 0.2));   // under the rim
    for (let i = 0; i < 260; i++) smallChip(rr(x0 + 6, x0 + W - 6), Y(0.07 + Math.pow(rnd(), 2) * 0.3));    // the foot
    for (const sg of [-1, 1]) for (let i = 0; i < 90; i++) { const y = rr(0.1, 1.15); smallChip(X(sg * (edgeU(spec, y) - Math.pow(rnd(), 2) * 0.12)), Y(y)); }
    for (const c of spec.ends ? ERIBS : LRIBS) for (const sg of [-1, 1]) for (let i = 0; i < 26; i++) smallChip(X(c + sg * RIB_T + gs() * 4 / S), Y(rr(0.3, 1.05)));
    // rust grown from every dent on this wall, with chips and runs below it
    const wu = (c) => [c[2] > 0 ? c[0] : null, c[0] > 1 ? -c[2] : null, c[2] < 0 ? -c[0] : null, c[0] < -1 ? c[2] : null][spec.w];
    for (const k of DENTS) {
      const u = wu(k.c); if (u === null || (spec.ends && Math.abs(k.c[0]) < 1.0) || (!spec.ends && Math.abs(k.c[2]) < 0.5)) continue;
      const dx = X(u), dy = Y(k.c[1]), sd = k.r * S * 0.36;
      rustPatch(dx, dy, sd, 160); rustPatch(dx + gs() * sd, dy + gs() * sd, sd * 0.6, 90, 1.5); rustPatch(dx + gs() * sd, dy + gs() * sd, sd * 0.5, 70);
      for (let i = 0; i < 70; i++) smallChip(dx + gs() * sd * 1.7, dy + gs() * sd * 1.4);
      for (let i = 0; i < 14; i++) streak(dx + gs() * sd * 1.2, dy + gs() * sd * 0.6, rr(40, 200), rr(1, 2.5), pick(["#4a2410", "#3a1c0d"]), rr(0.35, 0.6));
    }
    if (spec.ends && !inner) for (const lu of [-0.58, 0.58]) {
      const lx = X(lu), ly = Y(1.0);
      rustPatch(lx, ly, 14, 70); rustPatch(lx, Y(1.1), 10, 40, 1.6);
      for (let i = 0; i < 30; i++) smallChip(lx + gs() * 20, ly + gs() * 16);
      for (let i = 0; i < 14; i++) streak(lx + gs() * 12, ly + gs() * 6, rr(40, 160), rr(1, 2.6), "#4a2410", rr(0.4, 0.6));
    }
    for (let i = 0; i < 50; i++) blot(rr(x0, x0 + W), Y(rr(0.1, 1.1)), rr(15, 55), pick(["#5d3017", "#3a1c0d", "#2a1c0c"]), rr(0.08, 0.2));
    for (let i = 0; i < 40; i++) { const bx = rr(x0, x0 + W), by = Y(rr(0.15, 0.9)); for (let k = 0; k < 6; k++) line(bx + k * 2, by, rr(30, 90), rr(-0.15, 0.15), "#2a1a0a", 0.1, 3); }
    // 6 rust runs: many and thin, from the rim, ribs, foot seam and fittings
    for (let i = 0; i < 280; i++) streak(rr(x0, x0 + W), Y(rr(1.1, 1.2)), rr(30, 330), rr(1, 2.8), pick(["#4a2410", "#5d3017", "#3a1c0d", "#6d3a1c"]), rr(0.3, 0.6));
    for (const c of spec.ends ? ERIBS : LRIBS) for (let i = 0; i < 26; i++) streak(X(c + rr(-0.12, 0.12)), Y(rr(0.3, 1.08)), rr(40, 240), rr(1, 2.2), "#4a2410", rr(0.3, 0.55));
    for (let i = 0; i < 70; i++) streak(rr(x0, x0 + W), Y(rr(0.1, 0.5)), rr(20, 100), rr(1, 2.5), "#3a1c0d", rr(0.3, 0.5));
    // 7 scratches and scuffs
    for (let i = 0; i < 230; i++) {
      const y = 0.08 + Math.pow(rnd(), 1.5) * 1.0, x = rr(x0 + 5, x0 + W - 5), a = rr(-0.5, 0.5) + (rnd() < 0.5 ? 0 : Math.PI);
      const low = y < 0.4;
      line(x, Y(y), rr(8, 45), a, rnd() < (low ? 0.4 : 0.7) ? (inner ? "#b9a56a" : "#f2e3a0") : "#1b120a", rr(0.25, 0.6), rr(0.8, 1.6));
    }
    for (let i = 0; i < 10; i++) { const y = rr(0.1, 0.6), x = rr(x0 + 20, x0 + W - 100); for (let k = 0; k < 4; k++) line(x, Y(y) + k * 3, rr(60, 160), rr(-0.08, 0.08), "#e8d890", 0.25, 1.2); }
    if (inner) { // mud line at the foot, wet dark floor edge
      for (let x = x0; x < x0 + W; x += 5) dab(x, Y(0.07 + Math.abs(gs()) * 0.05), rr(3, 9), "#1f160c", 0.55);
    }
    if (inner) { g.globalAlpha = 0.3; g.fillStyle = "#1f1408"; g.fillRect(x0, y0, W, R.h); for (let i = 0; i < 30; i++) blot(rr(x0, x0 + W), rr(y0, y0 + R.h), rr(30, 90), "#120b05", rr(0.15, 0.35)); }
    // last fine grain over everything
    for (let i = 0; i < ng * 0.6; i++) px(rr(x0, x0 + W), rr(y0, y0 + R.h), rr(1, 3), rnd() < 0.5 ? "#e8d9a0" : "#000", rr(0.04, 0.12));
    g.restore();
  }

  panel(REG.o[0], { kind: "o", w: 0, ends: false, front: true });
  panel(REG.o[2], { kind: "o", w: 2, ends: false, front: false });
  panel(REG.o[1], { kind: "o", w: 1, ends: true });
  panel(REG.o[3], { kind: "o", w: 3, ends: true });
  panel(REG.i[0], { kind: "i", w: 0, ends: false });
  panel(REG.i[2], { kind: "i", w: 2, ends: false });
  panel(REG.i[1], { kind: "i", w: 1, ends: true });
  panel(REG.i[3], { kind: "i", w: 3, ends: true });

  // flat patches: rim tops, floors, lug
  function patch(R, base, spec) {
    g.save(); g.beginPath(); g.rect(R.x0, R.y0, R.w, R.h); g.clip();
    g.globalAlpha = 1; g.fillStyle = base; g.fillRect(R.x0, R.y0, R.w, R.h);
    for (let i = 0; i < (R.w * R.h) / 900 * spec.blots; i++) blot(rr(R.x0, R.x0 + R.w), rr(R.y0, R.y0 + R.h), rr(10, 60), pick(spec.cols), rr(0.15, 0.4));
    for (let i = 0; i < (R.w * R.h) / 16 * (spec.rust || 0.5); i++) dab(rr(R.x0, R.x0 + R.w), rr(R.y0, R.y0 + R.h), rr(1, 4), pick(RUST), rr(0.2, 0.5));
    for (let i = 0; i < (R.w * R.h) / 400 * (spec.orange || 0.3); i++) px(rr(R.x0, R.x0 + R.w), rr(R.y0, R.y0 + R.h), rr(1, 3), pick(FLECK), rr(0.4, 0.8));
    for (let i = 0; i < R.w * R.h / 25; i++) px(rr(R.x0, R.x0 + R.w), rr(R.y0, R.y0 + R.h), rr(1, 4), rnd() < 0.5 ? "#e0cfa0" : "#000", rr(0.05, 0.2));
    if (spec.extra) spec.extra(R);
    g.restore();
  }
  for (const R of REG.rt) patch(R, "#5a3a1e", { blots: 1, cols: ["#3a1c0d", "#6a6a66", "#7a4421"], rust: 1.2, orange: 0.6, extra: (r) => { for (let i = 0; i < r.w / 5; i++) dab(rr(r.x0, r.x0 + r.w), r.y0 + rr(2, 8), rr(1.5, 3.5), "#8a8782", rr(0.3, 0.6)); } });
  patch(REG.ft, "#3b2a15", { blots: 5, cols: ["#1c130a", "#5c3718", "#2c2a22", "#6a5a30"], rust: 1.1, orange: 0.4, extra: (r) => {
    for (let i = 0; i < 14; i++) rustPatch(rr(r.x0 + 30, r.x0 + r.w - 30), rr(r.y0 + 30, r.y0 + r.h - 30), rr(12, 30), 36);
    for (let i = 0; i < 6; i++) { const cx = rr(r.x0 + 100, r.x0 + r.w - 100), cy = rr(r.y0 + 80, r.y0 + r.h - 80); for (let k = 0; k < 40; k++) dab(cx + Math.cos(k / 6.4) * 40 + gs() * 4, cy + Math.sin(k / 6.4) * 22 + gs() * 3, rr(1, 3), "#9a8e60", 0.2); }
    for (let i = 0; i < 12; i++) blot(rr(r.x0 + 40, r.x0 + r.w - 40), rr(r.y0 + 40, r.y0 + r.h - 40), rr(20, 50), "#0c0804", rr(0.3, 0.6));
    for (let i = 0; i < 70; i++) dab(rr(r.x0, r.x0 + r.w), rr(r.y0, r.y0 + r.h), rr(1.5, 5), pick(["#2a1f10", "#5a4a28", "#3d3a22"]), rr(0.4, 0.8));
    for (let i = 0; i < 120; i++) line(rr(r.x0, r.x0 + r.w), rr(r.y0, r.y0 + r.h), rr(15, 80), rr(-0.3, 0.3), rnd() < 0.5 ? "#9a8a6a" : "#0d0805", rr(0.2, 0.5), rr(1, 2));
    for (let i = 0; i < 4; i++) { g.globalAlpha = 0.25; g.fillStyle = "#0c0804"; g.fillRect(rr(r.x0, r.x0 + r.w - 300), r.y0 + rr(30, r.h - 30), 300, 3); }
  } });
  patch(REG.fu, "#4a2a14", { blots: 4, cols: ["#1c130a", "#6d3a1c", "#3a2a22"], rust: 1.5, orange: 0.5, extra: (r) => { for (let i = 0; i < 40; i++) line(rr(r.x0, r.x0 + r.w), rr(r.y0, r.y0 + r.h), rr(15, 90), rr(-0.3, 0.3), "#0d0805", 0.4, 1.5); } });
  patch(REG.lug, "#55321a", { blots: 4, cols: ["#2a140a", "#7a4421", "#a9531d", "#4a4a48"], rust: 1.4, orange: 1.0, extra: (r) => { for (let i = 0; i < 60; i++) line(rr(r.x0, r.x0 + r.w), rr(r.y0, r.y0 + r.h), rr(10, 40), rr(0, 6.28), "#8a8782", 0.3, 1); } });

  g.globalAlpha = 1;
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

export default function make() {
  const group = new THREE.Group(); group.name = "skip bin";
  const parts = [buildShell(), skidGeo(0.42), skidGeo(-0.42)];
  for (const sx of [1, -1]) for (const sz of [1, -1]) parts.push(lugGeo(sx, sz * 0.58, sx === 1 && sz === -1));
  const geo = mergeGeometries(parts, false);
  const mat = new THREE.MeshStandardMaterial({ map: paint(), roughness: 0.8, metalness: 0.15 });
  const mesh = new THREE.Mesh(geo, mat); mesh.name = "skip";
  group.add(mesh);
  return group;
}
