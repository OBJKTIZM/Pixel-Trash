import * as THREE from "three";

const L = 0.76, R = 0.038;
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const sm = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
let seed = 11;
const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };

// ---- the one tube: round, pinches to a flat oval about a third along, kinks there ----
const crush = s => sm(0.14, 0.225, s) * (1 - sm(0.285, 0.355, s));
const halfA = s => R + (0.058 - R) * crush(s);
const halfB = s => R + (0.0075 - R) * crush(s) + 0.0025 * crush(s) * Math.sin(s * 310);
const yaw = s => 0.30 * sm(0.215, 0.30, s);

const STEP = 0.001, M = Math.round(L / STEP);
const cxs = [0], czs = [0];
for (let k = 0; k < M; k++) {
  const th = yaw((k + 0.5) * STEP);
  cxs.push(cxs[k] + Math.cos(th) * STEP);
  czs.push(czs[k] + Math.sin(th) * STEP);
}
function frame(s) {
  const f = clamp(s / STEP, 0, M), k = Math.min(Math.floor(f), M - 1), w = f - k;
  return { x: cxs[k] + (cxs[k + 1] - cxs[k]) * w, z: czs[k] + (czs[k + 1] - czs[k]) * w,
    th: yaw(s), A: halfA(s), B: halfB(s) };
}
function pt(s, phi, inset = 0, scale = 1) {
  const f = frame(s);
  const a = Math.max(f.A - inset, 0.0006), b = Math.max(f.B - inset, 0.0006);
  const lx = a * Math.cos(phi) * scale, ly = b * Math.sin(phi) * scale;
  return [f.x - Math.sin(f.th) * lx, f.B + ly, f.z + Math.cos(f.th) * lx];
}
const rowOf = phi => (1 - (phi + Math.PI) / (2 * Math.PI)) * 322;
const T = (px, row) => [px / 1024, 1 - row / 512];

// ---- texture: one 1024 x 512 sheet. Rows 0-322 are the tube band at real proportions ----
function makeTexture() {
  const cv = document.createElement("canvas"); cv.width = 1024; cv.height = 512;
  const c = cv.getContext("2d");
  c.fillStyle = "#a98658"; c.fillRect(0, 0, 1024, 512);
  const dab = (x, y, r, col, a) => {
    for (const oy of [0, -322, 322]) {
      const g = c.createRadialGradient(x, y + oy, 0, x, y + oy, r);
      g.addColorStop(0, col.replace("A", a)); g.addColorStop(1, col.replace("A", 0));
      c.fillStyle = g; c.fillRect(x - r, y + oy - r, r * 2, r * 2);
    }
  };
  c.save(); c.beginPath(); c.rect(0, 0, 1024, 322); c.clip();
  // paper fibre and grain
  for (let i = 0; i < 5000; i++) {
    const light = rnd() < 0.5;
    c.fillStyle = light ? `rgba(225,195,140,${0.05 + rnd() * 0.08})` : `rgba(80,55,25,${0.04 + rnd() * 0.08})`;
    c.fillRect(rnd() * 1024, rnd() * 322, 3 + rnd() * 14, 1);
  }
  for (let i = 0; i < 60; i++) dab(rnd() * 1024, rnd() * 322, 30 + rnd() * 60, "rgba(90,60,30,A)", 0.05);
  // spiral winding seams, pitch 200 px, 200 px per lap
  for (let x0 = -200; x0 < 1100; x0 += 200) {
    c.strokeStyle = "rgba(60,38,18,0.38)"; c.lineWidth = 2.2;
    c.beginPath(); c.moveTo(x0, 0); c.lineTo(x0 + 200, 322); c.stroke();
    c.strokeStyle = "rgba(235,205,150,0.30)"; c.lineWidth = 1.5;
    c.beginPath(); c.moveTo(x0 + 3, 0); c.lineTo(x0 + 203, 322); c.stroke();
    c.strokeStyle = "rgba(60,38,18,0.10)"; c.lineWidth = 7;
    c.beginPath(); c.moveTo(x0 - 5, 0); c.lineTo(x0 + 195, 322); c.stroke();
  }
  // printed lines, one dull blue-grey ink
  c.fillStyle = "rgba(52,70,86,0.6)"; c.font = "bold 24px sans-serif";
  c.fillText("ROLLED STOCK • KEEP DRY • DO NOT BEND", 70, 228);
  c.fillStyle = "rgba(52,70,86,0.5)"; c.font = "bold 28px sans-serif";
  c.fillText("NORTHLINE PRINT & PACK", 520, 38);
  c.fillRect(500, 12, 6, 34);
  c.fillStyle = "rgba(52,70,86,0.5)"; c.fillRect(930, 0, 18, 322); c.fillRect(955, 0, 6, 322);
  // water stain spreading from the open end (x = 0), tide-line at its edge
  for (let i = 0; i < 260; i++) {
    const y = rnd() * 322, front = 270 + 120 * Math.sin(y * 0.045) + 60 * Math.sin(y * 0.13 + 1);
    const bias = 1 - Math.abs(y - 241) / 322 * 0.5;
    dab(rnd() * front * bias, y, 20 + rnd() * 40, "rgba(70,44,18,A)", 0.06);
  }
  for (let y = 0; y < 322; y += 4) {
    const front = 270 + 120 * Math.sin(y * 0.045) + 60 * Math.sin(y * 0.13 + 1);
    dab(front * (1 - Math.abs(y - 241) / 322 * 0.5) + rnd() * 14, y, 12 + rnd() * 10, "rgba(55,34,12,A)", 0.16);
  }
  for (let i = 0; i < 90; i++) dab(rnd() * 300, 190 + rnd() * 110, 3 + rnd() * 7, "rgba(60,72,52,A)", 0.3);
  // grime along the underside, and on the pinched part
  for (let i = 0; i < 80; i++) dab(rnd() * 1024, 241 + (rnd() - 0.5) * 60, 15 + rnd() * 30, "rgba(40,30,20,A)", 0.12);
  for (let i = 0; i < 25; i++) dab(250 + rnd() * 80, rnd() * 322, 10 + rnd() * 16, "rgba(40,30,20,A)", 0.12);
  // sun-bleach on the upper side
  for (let i = 0; i < 40; i++) dab(rnd() * 1024, 70 + rnd() * 40, 30 + rnd() * 40, "rgba(235,215,170,A)", 0.07);

  const label = (ox, oy, clipPeel) => {
    c.save();
    if (clipPeel) {
      c.beginPath(); c.moveTo(430, 40 + oy);
      c.lineTo(700, 40 + oy); c.lineTo(716, 70 + oy); c.lineTo(690, 98 + oy);
      c.lineTo(722, 126 + oy); c.lineTo(694, 150 + oy); c.lineTo(712, 200 + oy); c.lineTo(430, 200 + oy);
      c.closePath(); c.clip();
    }
    c.fillStyle = "#e1d9c3"; c.fillRect(440, 62 + oy, 360, 120);
    c.fillStyle = "rgba(150,70,55,0.55)"; c.fillRect(440, 62 + oy, 360, 14);
    c.fillStyle = "rgba(60,60,60,0.65)"; c.font = "bold 12px sans-serif";
    c.fillText("SHIP TO", 452, 94 + oy);
    c.font = "bold 15px sans-serif";
    c.fillText("R. VANTERPOOL", 452, 114 + oy);
    c.font = "13px sans-serif";
    c.fillText("14 QUARRY LANE, UNIT 6", 452, 132 + oy);
    c.fillText("DOCKSIDE  40872", 452, 148 + oy);
    c.fillRect(452, 160 + oy, 120, 2);
    for (let x = 604; x < 690; x += 2 + (x % 5 === 0 ? 2 : 0)) c.fillRect(x, 100 + oy, 1 + (x % 3), 56);
    c.font = "bold 40px sans-serif"; c.fillText("A7", 730, 130 + oy);
    c.strokeStyle = "rgba(60,60,60,0.55)"; c.lineWidth = 2; c.strokeRect(712, 88 + oy, 78, 52);
    c.font = "bold 12px sans-serif"; c.fillText("TUBE 1 / 1", 716, 160 + oy);
    c.restore();
  };
  // label on the tube, peeled away from x = 700
  c.fillStyle = "rgba(30,20,10,0.25)"; c.fillRect(436, 66, 270, 120);
  label(0, 0, true);
  for (let i = 0; i < 40; i++) dab(700 + rnd() * 90, 70 + rnd() * 110, 8 + rnd() * 14, "rgba(215,195,150,A)", 0.22);
  for (let i = 0; i < 160; i++) {
    c.fillStyle = `rgba(225,215,190,${0.2 + rnd() * 0.4})`;
    c.fillRect(696 + rnd() * 70, 64 + rnd() * 118, 1 + rnd() * 6, 1 + rnd() * 2);
  }
  for (let i = 0; i < 18; i++) dab(440 + rnd() * 260, 62 + rnd() * 120, 10 + rnd() * 14, "rgba(70,50,30,A)", 0.12);
  c.restore();

  // copy of the whole label for the lifted flap, rows 340-460
  label(0, 278, false);
  for (let i = 0; i < 18; i++) dab(440 + rnd() * 360, 340 + rnd() * 120, 8 + rnd() * 12, "rgba(70,50,30,A)", 0.12);

  // patches: plastic cap, tube inside, cut paper edge
  c.fillStyle = "#d8d4c6"; c.fillRect(0, 470, 60, 42);
  for (let i = 0; i < 40; i++) dab(rnd() * 60, 470 + rnd() * 42, 6 + rnd() * 8, "rgba(90,80,60,A)", 0.14);
  c.fillStyle = "#6a4f30"; c.fillRect(70, 470, 60, 42);
  for (let i = 0; i < 20; i++) dab(70 + rnd() * 60, 470 + rnd() * 42, 8 + rnd() * 8, "rgba(30,20,10,A)", 0.18);
  c.fillStyle = "#c6b088"; c.fillRect(140, 470, 60, 42);
  for (let i = 0; i < 20; i++) dab(140 + rnd() * 60, 470 + rnd() * 42, 6 + rnd() * 6, "rgba(90,60,30,A)", 0.15);

  // plug face: rolled bright rim, a shadowed step, the sunk disc. Radius 56 px is 41.5 mm.
  const disc = (x, y, r, col) => { c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); };
  const soft = (x, y, r, col, a) => {
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, col.replace("A", a)); g.addColorStop(1, col.replace("A", 0));
    c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2);
  };
  disc(60, 395, 60, "#f6f3e8"); disc(60, 395, 48, "#a5a193"); disc(60, 395, 46.5, "#c3bfb1"); disc(60, 395, 42, "#c9c5b7");
  c.save(); c.beginPath(); c.arc(60, 395, 60, 0, 7); c.clip();
  for (let i = 0; i < 26; i++) soft(5 + rnd() * 110, 340 + rnd() * 110, 14 + rnd() * 18, "rgba(90,80,60,A)", 0.045);
  c.restore();
  // the tube's far end with the plug off: cut edge round a dark mouth. Radius 51 px is 38 mm.
  disc(180, 395, 55, "#c6b088"); disc(180, 395, 48, "#3a2a19"); soft(180, 395, 46, "rgba(12,8,4,A)", 0.75);
  // inside of the open end: row 340 is the torn rim, row 440 the deep end
  const lg = c.createLinearGradient(0, 340, 0, 440);
  lg.addColorStop(0, "#6a4f30"); lg.addColorStop(0.35, "#5c4429"); lg.addColorStop(1, "#33241a");
  c.fillStyle = lg; c.fillRect(245, 332, 175, 118);
  for (let i = 0; i < 24; i++) soft(265 + rnd() * 135, 355 + rnd() * 70, 8 + rnd() * 10, "rgba(30,20,10,A)", 0.18);

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  return tex;
}

// ---- mesh: corners are given by hand; rings with different side counts are stitched together ----
const TAU = 2 * Math.PI;
const even = (n, from = -Math.PI) => Array.from({ length: n + 1 }, (_, i) => from + (TAU * i) / n);
const sub = (a, b) => a.map((v, i) => v - b[i]);
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = a => { const l = Math.hypot(...a) || 1; return a.map(v => v / l); };
const dist = (a, b) => Math.hypot(...sub(a, b));
const axis = s => { const th = yaw(s); return [Math.cos(th), 0, Math.sin(th)]; };

// smooth normal of a surface fn(s, phi), measured over about one old ring so the small ripple stays soft
function normalOf(fn, s, phi, lo = 0, hi = L, h = 0.012) {
  const ds = sub(fn(Math.min(s + h, hi), phi), fn(Math.max(s - h, lo), phi));
  const dp = sub(fn(s, phi + 0.15), fn(s, phi - 0.15));
  return unit(cross(ds, dp));
}

class Mesh {
  constructor() { this.p = []; this.nm = []; this.uv = []; this.i = []; }
  v(p, n, uv) { this.p.push(p); this.nm.push(n); this.uv.push(uv); return this.p.length - 1; }
  // a and b: { phis, ids }, b further along the tube. mid(phi) is the true surface halfway, to pick each diagonal
  stitch(a, b, flip, mid) {
    let i = 0, j = 0;
    const tri = (x, y, z) => this.i.push(...(flip ? [x, z, y] : [x, y, z]));
    while (i < a.ids.length - 1 || j < b.ids.length - 1) {
      let stepA;
      if (i === a.ids.length - 1) stepA = false;
      else if (j === b.ids.length - 1) stepA = true;
      else {
        const na = a.phis[i + 1], nb = b.phis[j + 1];
        if (Math.abs(na - nb) < 1e-6 && Math.abs(a.phis[i] - b.phis[j]) < 1e-6 && mid) {
          const m = mid((na + a.phis[i]) / 2), P = this.p, half = (x, y) => P[x].map((q, k) => (q + P[y][k]) / 2);
          stepA = dist(half(a.ids[i + 1], b.ids[j]), m) < dist(half(a.ids[i], b.ids[j + 1]), m);
        } else stepA = na + a.phis[i] < nb + b.phis[j] - 1e-6;
      }
      if (stepA) { tri(a.ids[i], b.ids[j], a.ids[i + 1]); i++; } else { tri(a.ids[i], b.ids[j], b.ids[j + 1]); j++; }
    }
  }
  // flat polygon, ids in order round the tube, without a centre point; front looks along the tube, back the other way
  poly(ids, front) {
    const go = q => {
      if (q.length < 3) return;
      if (q.length === 3) { this.i.push(...(front ? [q[0], q[2], q[1]] : q)); return; }
      const next = [];
      for (let k = 0; k < q.length; k += 2) {
        next.push(q[k]);
        if (k + 1 < q.length) { const t = [q[k], q[k + 1], q[(k + 2) % q.length]]; this.i.push(...(front ? [t[0], t[2], t[1]] : t)); }
      }
      go(next);
    };
    go(ids);
  }
  geo() {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.p.flat(), 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(this.nm.flat(), 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(this.uv.flat(), 2));
    g.setIndex(this.i);
    return g;
  }
}

export default function make(step) {
  if (step === "under") return null;
  const tex = makeTexture();
  const kraft = new THREE.MeshStandardMaterial({ name: "kraft", map: tex, roughness: 0.92, metalness: 0 });
  const plastic = new THREE.MeshStandardMaterial({ name: "plastic", map: tex, roughness: 0.6, metalness: 0 });
  const paper = new THREE.MeshStandardMaterial({ name: "label paper", map: tex, roughness: 0.85, metalness: 0, side: THREE.DoubleSide });

  // torn rim: [sixteenth of the way round, mm set back]. The detailed model's sixteen, less two that lay on a straight line
  const torn = [[0, 2.4], [1, 9.5], [2, 4.4], [4, 8], [5, 4.3], [6, 17.7], [7, 14], [8, 6], [9, 15.6], [10.6, 9.5], [12, 5.2],
    [13, 10.8], [14, 6.8], [15, 11.5], [16, 2.4]].map(([i, mm]) => [-Math.PI + (TAU * i) / 16, mm / 1000]);
  const rimPhis = torn.map(t => t[0]);

  // ---- tube: skin, torn edge, inside, and the end behind the plug ----
  const tube = new Mesh();
  const skin = (phis, sAt) => ({ phis, ids: phis.map((phi, k) => {
    const s = sAt(k);
    return tube.v(pt(s, phi), normalOf(pt, s, phi), [s / L, 1 - rowOf(phi) / 512]);
  }) });
  // round lengths have 12 sides; the flat pinch has 8, with a corner on each folded edge
  const bands = [[0.13, 12], [0.17, 12], [0.2, 8], [0.222, 8], [0.24, 8], [0.27, 8], [0.30, 8], [0.32, 12], [0.35, 12], [L, 12]];
  let last = skin(rimPhis, k => torn[k][1]), lastS = 0.008;
  for (const [s, n] of bands) {
    const r = skin(even(n), () => s), ms = (s + lastS) / 2;
    tube.stitch(last, r, false, phi => pt(ms, phi));
    last = r; lastS = s;
  }
  const wall = 0.0022, back = [-1, 0, 0], cut = T(170, 490);
  const rimRing = inset => ({ phis: rimPhis, ids: torn.map(([phi, s]) => tube.v(pt(s, phi, inset), back, cut)) });
  tube.stitch(rimRing(0), rimRing(wall), true);
  const inUV = (s, phi) => T(250 + 160 * (phi + Math.PI) / TAU, 340 + 100 * s / 0.135);
  const inward = (s, phi) => normalOf(pt, s, phi).map(v => -v);
  const lip = { phis: rimPhis, ids: torn.map(([phi, s]) => tube.v(pt(s, phi, wall), inward(s, phi), inUV(s, phi))) };
  const deepPhis = even(8);
  const deep = { phis: deepPhis, ids: deepPhis.map(phi => tube.v(pt(0.135, phi, 0.003), inward(0.135, phi), inUV(0.135, phi))) };
  tube.stitch(lip, deep, true);
  tube.poly(deepPhis.slice(0, 8).map(phi => tube.v(pt(0.135, phi, 0.003), back, T(330, 440))), false);
  const endN = axis(L);
  tube.poly(even(12).slice(0, 12).map(phi => tube.v(pt(L, phi), endN, T(180 + 51 * Math.cos(phi), 395 - 51 * Math.sin(phi)))), true);

  // ---- plug: one rim band and two flat faces ----
  const plug = new Mesh(), f1 = frame(L), side = [-Math.sin(f1.th), 0, Math.cos(f1.th)];
  const plugPhis = even(14, -Math.PI / 2);
  const at = (phi, rad, ds) => [0, 1, 2].map(k => [f1.x, f1.B, f1.z][k] + endN[k] * ds + side[k] * Math.cos(phi) * rad + (k === 1 ? Math.sin(phi) * rad : 0));
  const out = (phi, lean) => unit([0, 1, 2].map(k => side[k] * Math.cos(phi) + (k === 1 ? Math.sin(phi) : 0) + endN[k] * lean));
  const pr = [[-0.001, 0.0415, 0, 475], [0.0062, 0.0412, 0.6, 505]].map(([ds, rad, lean, row]) => ({ phis: plugPhis,
    ids: plugPhis.map((phi, k) => plug.v(at(phi, rad, ds), out(phi, lean), T(4 + 52 * k / 14, row))) }));
  plug.stitch(pr[0], pr[1], false);
  plug.poly(plugPhis.slice(0, 14).map(phi => plug.v(at(phi, 0.0412, 0.0062), endN, T(60 + 55.6 * Math.cos(phi), 395 - 55.6 * Math.sin(phi)))), true);
  plug.poly(plugPhis.slice(0, 14).map(phi => plug.v(at(phi, 0.0415, -0.001), endN.map(v => -v), T(30, 490))), false);

  // ---- the label's free end, curling up off the tube. Its corners sit over the tube's own ----
  const flap = new Mesh(), sF = 700 / 1024 * L, len = 0.052;
  const flapPhis = [-0.4, 0, Math.PI / 6, Math.PI / 3, Math.PI / 2, 1.9];
  const curl = (s, phi) => { const t = (s - sF) / len; return pt(s, phi, 0, 1 + (0.0008 + 0.03 * t * t) / R); };
  let prev = null;
  for (const t of [0, 0.5, 1]) {
    const s = sF + len * t;
    const r = { phis: flapPhis, ids: flapPhis.map(phi => flap.v(curl(s, phi), normalOf(curl, s, phi, sF, sF + len, 0.008), T(700 + 74 * t, rowOf(phi) + 278))) };
    if (prev) flap.stitch(prev, r, false, phi => curl(s - len / 4, phi));
    prev = r;
  }

  const group = new THREE.Group(); group.name = "mailing tube";
  for (const [name, m, mat] of [["tube", tube, kraft], ["plug", plug, plastic], ["label flap", flap, paper]]) {
    const mesh = new THREE.Mesh(m.geo().translate(-0.378935, 0.0035, -0.065892), mat);
    mesh.name = name; group.add(mesh);
  }
  return group;
}
