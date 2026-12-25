// Skip bin baseline: the skip from experiments/scout/skip-bin in as few triangles as look the same at 3 m.
// make() is the baseline, make("under") one step too far. Metres, Y up, front +Z.
// The painting is the detailed model's own. The shading of its ribs, dents and rim is baked into a normal map.
import * as THREE from "three";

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

// The detailed model's own wall, with its ribs, dents and rolled rim. Only its shading is used: it is baked into the
// normal map.
function detailedShell() {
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
  return { pos, nor, uv };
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

  // the lug again, twice as large on an empty corner, with its hole cut out
  g.globalAlpha = 1; g.drawImage(cv, REG.lug.x0, REG.lug.y0, REG.lug.w, REG.lug.h, HOLED.x0, HOLED.y0, 2 * REG.lug.w, 2 * REG.lug.h);
  { const [x, y] = lugPx(LUG.hole[0], LUG.hole[1]), r = 0.027 * 2 * S; g.globalAlpha = 0.6; g.strokeStyle = "#1c0e07"; g.lineWidth = 5; g.beginPath(); g.arc(x, y, r + 1, 0, 6.2832); g.stroke();
    g.globalAlpha = 1; g.globalCompositeOperation = "destination-out"; g.fillStyle = "#000"; g.beginPath(); g.arc(x, y, r, 0, 6.2832); g.fill(); g.globalCompositeOperation = "source-over"; }
  g.globalAlpha = 1;
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

// ------------------------------- geometry ----------------------------------
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], crs = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const nrm = (a) => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const uvOf = (px, py) => [px / SIZE, 1 - py / SIZE];

class Part {
  constructor() { this.p = []; this.uv = []; this.n = []; }
  tri(P, U, N) { const f = nrm(crs(sub(P[1], P[0]), sub(P[2], P[0]))); for (let k = 0; k < 3; k++) { this.p.push(...P[k]); this.uv.push(...U[k]); this.n.push(...(N ? N[k] : f)); } }
  face(P, U, N) { for (let i = 1; i < P.length - 1; i++) this.tri([P[0], P[i], P[i + 1]], [U[0], U[i], U[i + 1]], N && [N[0], N[i], N[i + 1]]); }
  mesh(name, material) {
    const g = new THREE.BufferGeometry();
    for (const [k, a, n] of [["position", this.p, 3], ["uv", this.uv, 2], ["normal", this.n, 3]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, n));
    const m = new THREE.Mesh(g, material); m.name = name; return m;
  }
}

// ---- the detailed wall's shading, turned into a normal map for the few large faces that stand in for it ----
const NT = 1024;
// Goes through the texels of one triangle: put(texel, weights). grow: how many texels past its edges.
function texels(U, grow, put) {
  const [a, b, c] = U.map(([u, v]) => [u * NT, (1 - v) * NT]), D = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]); if (Math.abs(D) < 1e-6) return;
  const l = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]), g = [l(b, c), l(c, a), l(a, b)].map((e) => -grow * e / Math.abs(D) - 1e-6);
  for (let y = Math.max(0, Math.floor(Math.min(a[1], b[1], c[1]) - grow)); y <= Math.min(NT - 1, Math.max(a[1], b[1], c[1]) + grow); y++)
    for (let x = Math.max(0, Math.floor(Math.min(a[0], b[0], c[0]) - grow)); x <= Math.min(NT - 1, Math.max(a[0], b[0], c[0]) + grow); x++) {
      const px = x + 0.5 - a[0], py = y + 0.5 - a[1], s = (px * (c[1] - a[1]) - (c[0] - a[0]) * py) / D, r = ((b[0] - a[0]) * py - px * (b[1] - a[1])) / D, w = [1 - s - r, s, r];
      if (w[0] >= g[0] && w[1] >= g[1] && w[2] >= g[2]) put(y * NT + x, w);
    }
}
const mix = (A, w) => [0, 1, 2].map((q) => A[0][q] * w[0] + A[1][q] * w[1] + A[2][q] * w[2]);
function normalMap(part, count) {   // count: how many of the part's corners lie on the wall
  const want = new Float32Array(NT * NT * 3), shell = detailedShell(), get = (s, i, k) => [...s.slice(i * k, i * k + k)];
  const each = (P, U, N, n, grow, f) => { for (let i = 0; i < n; i += 3) { const t = [i, i + 1, i + 2], u = t.map((j) => get(U, j, 2)); f(t.map((j) => get(P, j, 3)), u, t.map((j) => get(N, j, 3)), grow); } };
  for (const grow of [3, 0]) each(shell.pos, shell.uv, shell.nor, shell.pos.length / 3, grow, (P, U, N) => texels(U, grow, (i, w) => want.set(nrm(mix(N, w)), i * 3)));
  const cv = document.createElement("canvas"); cv.width = cv.height = NT; const g = cv.getContext("2d"), img = g.createImageData(NT, NT), d = img.data;
  for (let i = 0; i < d.length; i += 4) { d[i] = d[i + 1] = 128; d[i + 2] = d[i + 3] = 255; }
  for (const grow of [3, 0]) each(part.p, part.uv, part.n, count, grow, (P, U, N) => {
    const e1 = sub(P[1], P[0]), e2 = sub(P[2], P[0]), a = [U[1][0] - U[0][0], U[1][1] - U[0][1]], b = [U[2][0] - U[0][0], U[2][1] - U[0][1]], s = Math.sign(a[0] * b[1] - a[1] * b[0]);
    texels(U, grow, (i, w) => {
      const m = [want[i * 3], want[i * 3 + 1], want[i * 3 + 2]]; if (!m[0] && !m[1] && !m[2]) return;
      // the same frame three.js works out in the shader, from the way the picture lies on the face
      const n = nrm(mix(N, w)), q1 = crs(e2, n), q0 = crs(n, e1); let T = add([q1[0] * a[0], q1[1] * a[0], q1[2] * a[0]], q0, b[0]), B = add([q1[0] * a[1], q1[1] * a[1], q1[2] * a[1]], q0, b[1]);
      const k = s / Math.sqrt(Math.max(dot(T, T), dot(B, B))); T = T.map((v) => v * k); B = B.map((v) => v * k);
      const tt2 = dot(T, T), bb = dot(B, B), tb = dot(T, B), mt = dot(m, T), mb = dot(m, B), det = tt2 * bb - tb * tb, z = Math.max(0.05, dot(m, n));
      const o = nrm([(mt * bb - mb * tb) / det, (mb * tt2 - mt * tb) / det, z]);
      for (let q = 0; q < 3; q++) d[i * 4 + q] = Math.round((o[q] * 0.5 + 0.5) * 255);
    });
  });
  g.putImageData(img, 0, 0); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.NoColorSpace; t.anisotropy = 4; return t;
}

// ---- the box ----
// A place on wall w (0 front, 1 right, 2 back, 3 left): u along it, seen from outside, y up, a out of it; then dented.
const at = (w, u, y, a = 0) => { const p = dent(wpos(w, u, a, y)); return [p.x, p.y, p.z]; };
const patchUV = (R, u, y) => uvOf(R.cx + u * S, R.y0 + (1.24 - y) * S);
// The corners kept along the top of each wall, from left to right, and along its foot. One foot corner, two at the top.
const TOP = [[0.28, 0.98], [0.16], [-0.52, 0.28], [-0.4, 0.16]];
const UL = (w, y) => (w % 2 ? HW(y) : HL(y));

function box(part, inner) {
  const reg = inner ? REG.i : REG.o, d = inner ? T : 0;
  const foot = (w, s) => { const [cx, cz] = [[s, 1], [1, -s], [-s, -1], [-1, s]][w], p = dent(new THREE.Vector3(cx * (HL(FY) - 0.016 - d), FY + (inner ? 0.005 : 0), cz * (HW(FY) - 0.016 - d))); return { p: [p.x, p.y, p.z], u: s * (UL(w, FY) - 0.016), y: FY }; };
  const on = (w, u, y, push = 0) => ({ p: at(w, u, y, push - d), u, y });
  const edge = (w, s) => { const y = 0.5, [cx, cz] = [[s, 1], [1, -s], [-s, -1], [-1, s]][w], p = dent(new THREE.Vector3(cx * (HL(y) - 0.014 - d), y, cz * (HW(y) - 0.014 - d))); return { p: [p.x, p.y, p.z], u: s * (UL(w, y) - 0.014), y }; };
  // inside, the wall runs up to the rim's top edge; outside, to the fold under the rim
  const yt = inner ? RT : WT, off = inner ? -0.014 : 0, U = (w) => UL(w, yt) - CH, top = (w, u) => ({ p: at(w, u, yt, off), u, y: yt });
  // the corners are cut off at the foot as they are at the top; inside, where it is dark, the foot has one point
  const low = (w, s) => (inner ? foot(w, s) : on(w, s * (UL(w, FY) - CH), FY));
  const walls = [0, 1, 2, 3].map((w) => ({ F0: low(w, -1), F1: low(w, 1), R: [-U(w), ...TOP[w], U(w)].map((u) => top(w, u)) }));
  const [a, b, c, e] = walls, tris = [[], [], [], []];
  const fan = (t, m, ring) => ring.forEach((q, i) => t.push([m, q, ring[(i + 1) % ring.length]]));
  const M0 = on(0, -0.8, 0.55), M2 = on(2, -0.52, 0.72), FM = on(2, -0.52, FY), C0 = edge(0, -1), C3 = edge(3, 1), C1 = edge(1, -1), C2 = edge(0, 1), C4 = edge(1, 1), C5 = edge(2, -1);   // C: three of the four corners are bent halfway up, the back left one is straight enough
  fan(tris[0], M0, [a.F0, a.F1, a.R[1], a.R[0], C0]); tris[0].push([a.F1, a.R[2], a.R[1]], [a.F1, C2, a.R[2]], [C2, a.R[3], a.R[2]]);
  tris[1].push([b.F0, b.R[1], C1], [C1, b.R[1], b.R[0]], [b.F0, b.F1, b.R[1]], [b.F1, C4, b.R[1]], [C4, b.R[2], b.R[1]]);
  fan(tris[2], M2, [c.F0, FM, c.F1, c.R[2], c.R[1], c.R[0], C5]); tris[2].push([c.F1, c.R[3], c.R[2]]);
  tris[3].push([e.F0, e.R[1], e.R[0]], [e.F0, e.F1, e.R[1]], [e.F1, e.R[2], e.R[1]], [e.F1, C3, e.R[2]], [C3, e.R[3], e.R[2]]);
  // the cut corners, painted with the long wall's end: from the bend halfway up to two corners at the top and, outside, two at the foot
  const cut = (w, s, own, other, ownF, otherF, mid) => {
    const side = (q, y) => ({ p: q.p, y: q.y, u: s * UL(w, y) }), o = side(other, yt), f = side(otherF, FY), put = (...t) => tris[w].push(s > 0 ? t : t.reverse());
    put(mid || (inner ? ownF : f), o, own); if (!inner) put(ownF, f, mid || own);
  };
  cut(0, 1, a.R.at(-1), b.R[0], a.F1, b.F0, C2); cut(2, -1, c.R[0], b.R.at(-1), c.F0, b.F1, C5); cut(2, 1, c.R.at(-1), e.R[0], c.F1, e.F0); cut(0, -1, a.R[0], e.R.at(-1), a.F0, e.F1, C0);
  tris.forEach((list, w) => {
    const sum = new Map();
    for (const t of list) { const n = crs(sub(t[1].p, t[0].p), sub(t[2].p, t[0].p)); for (const q of t) sum.set(q, add(sum.get(q) || [0, 0, 0], n)); }
    for (const t of list) { const o = inner ? [t[0], t[2], t[1]] : t; part.tri(o.map((q) => q.p), o.map((q) => patchUV(reg[w], q.u, q.y)), o.map((q) => nrm(sum.get(q)).map((v) => (inner ? -v : v)))); }
  });
  const ring = inner ? [a.F0, a.F1, c.F0, FM, c.F1] : [a.F0, a.F1, b.F0, b.F1, c.F0, FM, c.F1, e.F0, e.F1], R = inner ? REG.ft : REG.fu, plan = (p) => uvOf(R.cx + p[0] * S, R.cy + p[2] * S);
  const floor = (inner ? ring : [...ring].reverse()).map((q) => q.p);
  return { floor: () => part.face(floor, floor.map(plan)), tris };
}

// The rolled rim: a lip leaning out, its rounded upper side leaning back in, and the strip on top that shows the steel's
// thickness.
function rim(part) {
  const pts = []; for (let w = 0; w < 4; w++) { const U = UL(w, WT) - CH; for (const u of [-U, ...TOP[w], U]) pts.push([w, u]); }
  const rows = [[WT, 0], [1.19, 0.04], [RT, 0.022], [RT, -0.014]].map(([y, a]) => ({ y, p: pts.map(([w, u]) => at(w, u, y, a)) }));
  // the lip's shading runs smoothly on from the wall and over its fold, or the normal map leaves a hairline along each
  const soft = rows.map(() => pts.map(() => [0, 0, 0]));
  for (let k = 0; k < 2; k++) pts.forEach((_, i) => { const j = (i + 1) % pts.length, a = rows[k].p, b = rows[k + 1].p, n = nrm(crs(sub(a[j], a[i]), sub(b[i], a[i]))); for (const [r, c] of [[k, i], [k, j], [k + 1, i], [k + 1, j]]) soft[r][c] = add(soft[r][c], n); });
  soft[0] = pts.map(([w, u]) => { const o = at(w, u, WT); return crs(sub(at(w, u + 0.05, WT), o), sub(o, at(w, u, WT - 0.3))); });
  pts.forEach(([w, u], i) => {
    const j = (i + 1) % pts.length, long = pts[j][0] === w ? w : w % 2 ? pts[j][0] : w, own = w === long;   // a cut corner is painted with its long wall
    const ua = own ? u : -UL(long, WT), ub = pts[j][0] === long ? pts[j][1] : UL(long, WT), R = REG.o[long], Q = REG.rt[long], q = (x, v) => uvOf(Q.cx + x * S, Q.y0 + 2 + v * 12);
    for (let k = 0; k < rows.length - 1; k++) { const a = rows[k], b = rows[k + 1], top = k === rows.length - 2;
      part.face([a.p[i], a.p[j], b.p[j], b.p[i]], top ? [q(ua, 0), q(ub, 0), q(ub, 1), q(ua, 1)] : [patchUV(R, ua, a.y), patchUV(R, ub, a.y), patchUV(R, ub, b.y), patchUV(R, ua, b.y)], top ? null : [soft[k][i], soft[k][j], soft[k + 1][j], soft[k + 1][i]].map(nrm)); }
  });
}

// A rib stands on the coarse wall: found by its place on the wall's own faces.
function wallPoint(tris, u, y, out) {
  let best = null;
  for (const t of tris) { const [a, b, c] = t, D = (b.u - a.u) * (c.y - a.y) - (c.u - a.u) * (b.y - a.y), s = ((u - a.u) * (c.y - a.y) - (c.u - a.u) * (y - a.y)) / D, r = ((b.u - a.u) * (y - a.y) - (u - a.u) * (b.y - a.y)) / D, m = Math.min(s, r, 1 - s - r);
    if (!best || m > best.m) best = { m, p: mix([a.p, b.p, c.p], [1 - s - r, s, r]), n: nrm(crs(sub(b.p, a.p), sub(c.p, a.p))) }; }
  return add(best.p, best.n, out);
}
// Ribs have no normal map of their own: they share the wall's painting, and its shading there is meant for the flat wall.
// Their corners' normals are averaged round the rib instead, as on the detailed model.
function rib(part, tris, w, c) {
  const q = (du, y, a) => ({ p: wallPoint(tris[w], c + du, y, a), uv: patchUV(REG.o[w], c + du, y), y });
  const y0 = 0.07, y1 = 0.3, y2 = 1.0, y3 = 1.145, k = -0.009, [f0, f1, t0, t1] = [q(-RIB_B, y0, k), q(RIB_B, y0, k), q(-RIB_B, y3, k), q(RIB_B, y3, k)];
  const [b0, b1, c0, c1] = [q(-RIB_T, y1, RIB_A), q(RIB_T, y1, RIB_A), q(-RIB_T, y2, 0.05), q(RIB_T, y2, 0.05)];
  // a side stays on the wall: where the wall is dented in behind it, it gets one more corner at the deepest place
  const foot = (du, a, b) => { let far = 0.014, best = null; for (let y = a.y + 0.04; y < b.y - 0.03; y += 0.02) { const m = q(du, y, k), l = (y - a.y) / (b.y - a.y), gap = Math.abs(dot(sub(add(a.p, sub(b.p, a.p), l), m.p), nrm(sub(q(du, y, 0.1).p, m.p)))); if (gap > far) { far = gap; best = m; } } return best ? [...foot(du, a, best), best, ...foot(du, best, b)] : []; };
  const faces = [[f0, f1, b1, b0], [b0, b1, c1, c0], [c0, c1, t1, t0], [b0, c0, t0, ...foot(-RIB_B, f0, t0).reverse(), f0], [c1, b1, f1, ...foot(RIB_B, f1, t1), t1]], sum = new Map();
  for (const v of faces) for (let i = 1; i < v.length - 1; i++) { const n = crs(sub(v[i].p, v[0].p), sub(v[i + 1].p, v[0].p)); for (const o of [v[0], v[i], v[i + 1]]) sum.set(o, add(sum.get(o) || [0, 0, 0], n)); }
  for (const o of [f0, f1, t0, t1, ...faces[3], ...faces[4]]) if (![b0, b1, c0, c1].includes(o)) { const n = nrm(sub(q(0, o.y, 1).p, q(0, o.y, 0).p)); sum.set(o, add(nrm(sum.get(o)), n, 1.5)); }   // along its foot a rib fades into the wall
  for (const v of faces) part.face(v.map((o) => o.p), v.map((o) => o.uv), v.map((o) => nrm(sum.get(o))));
}

// ---- the lugs: plates with a cut-out hole, their roots carried in until they meet the dented wall ----
const LUG = { yl: 0.88, yh: 1.13 }; LUG.x0 = HL(LUG.yl) - 0.05; LUG.x1 = HL(LUG.yh) - 0.05; LUG.xo = HL(1.0) + 0.12; LUG.hole = [LUG.xo - 0.07, 1.0];
const HOLED = { x0: 1530, y0: 1645 }, lugPx = (x, y) => [HOLED.x0 + (x - LUG.x0 + 0.1) * 2 * S, HOLED.y0 + (1.25 - y) * 2 * S];
function lug(part, tris, side, zc, bent) {
  const { yl, yh, xo } = LUG, h = 0.02, co = Math.cos(-0.5), si = Math.sin(-0.5);
  const place = (x, y, z) => { if (bent) { const dx = x - LUG.x0, dy = y - 0.9; x = LUG.x0 + dx * co - dy * si; y = 0.9 + dx * si + dy * co; } return side > 0 ? [x, y, zc + z] : [-x, y, -(zc + z)]; };
  const hit = (y) => {   // how far in the root has to start: where the plate's line meets the wall, and 15 mm more
    const o = place(xo, y, 0), d = nrm(sub(place(xo - 1, y, 0), o)); let best = 9;
    for (const t of tris[side > 0 ? 1 : 3]) { const [a, b, c] = t.map((q) => q.p), n = crs(sub(b, a), sub(c, a)), k = dot(sub(a, o), n) / dot(d, n), p = add(o, d, k);
      if (k > 0 && [[a, b], [b, c], [c, a]].every(([p0, p1]) => dot(crs(sub(p1, p0), sub(p, p0)), n) >= -1e-4)) best = Math.min(best, k); }
    return best < 9 ? xo - best - 0.015 : LUG.x0; };
  const pts = [[hit(yl), yl], [xo - 0.05, yl], [xo, yl + 0.05], [xo, yh - 0.05], [xo - 0.05, yh], [hit(yh), yh]], uv = pts.map(([x, y]) => uvOf(...lugPx(x, y)));
  const F = pts.map(([x, y]) => place(x, y, h)), B = pts.map(([x, y]) => place(x, y, -h));
  part.face(F, uv); part.face([...B].reverse(), [...uv].reverse());
  for (let i = 0; i < 5; i++) { const n = i + 1, e = (x, y, z) => uvOf(...lugPx(x + z, y)); part.face([B[i], B[n], F[n], F[i]], [e(...pts[i], -h), e(...pts[n], -h), e(...pts[n], h), e(...pts[i], h)]); }
}

export default function make(step) {
  const under = step === "under", shell = new Part(), outer = box(shell, false), inner = box(shell, true);
  rim(shell); const count = shell.p.length / 3, plain = new Part();   // plain: what has no normal map
  for (let w = 0; w < 4; w++) if (!under || w % 2 === 0) for (const c of w % 2 ? ERIBS : LRIBS) rib(plain, outer.tris, w, c);
  outer.floor(); inner.floor();
  // the two rails under the floor: no top, it lies against the floor
  for (const z of [0.42, -0.42]) { const x0 = -1.28, x1 = z < 0 ? 1.265 : 1.28, z0 = z - 0.05, z1 = z + 0.05, y1 = 0.065, m = (x, y, v) => uvOf(REG.fu.cx + x * S, REG.fu.cy + (v + y) * S);
    shell.face([[x0, 0, z1], [x1, 0, z1], [x1, y1, z1], [x0, y1, z1]], [m(x0, 0, z), m(x1, 0, z), m(x1, y1, z), m(x0, y1, z)]);
    shell.face([[x1, 0, z0], [x0, 0, z0], [x0, y1, z0], [x1, y1, z0]], [m(x1, 0, z), m(x0, 0, z), m(x0, y1, z), m(x1, y1, z)]);
    shell.face([[x0, 0, z0], [x1, 0, z0], [x1, 0, z1], [x0, 0, z1]], [m(x0, 0, z0), m(x1, 0, z0), m(x1, 0, z1), m(x0, 0, z1)]);
    shell.face([[x1, 0, z1], [x1, 0, z0], [x1, y1, z0], [x1, y1, z1]], [m(1.1, 0, z0), m(1.2, 0, z0), m(1.2, 0.065, z0), m(1.1, 0.065, z0)]);
    shell.face([[x0, 0, z0], [x0, 0, z1], [x0, y1, z1], [x0, y1, z0]], [m(-1.2, 0, z0), m(-1.1, 0, z0), m(-1.1, 0.065, z0), m(-1.2, 0.065, z0)]); }
  for (const sx of [1, -1]) for (const sz of [1, -1]) lug(plain, outer.tris, sx, sz * 0.58, sx === 1 && sz === -1);
  const look = { map: paint(), normalMap: normalMap(shell, count), roughness: 0.8, metalness: 0.15 };
  const group = new THREE.Group(); group.name = "skip bin";
  group.add(shell.mesh("skip", new THREE.MeshStandardMaterial({ ...look, name: "steel" })), plain.mesh("ribs and lugs", new THREE.MeshStandardMaterial({ map: look.map, roughness: 0.8, metalness: 0.15, name: "steel, cut out", alphaTest: 0.5 })));
  return group;
}
