import * as THREE from "three";

const L = 0.76, R = 0.038, N = 16;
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
const phiOf = i => -Math.PI + (2 * Math.PI * i) / N;
const rowOf = phi => (1 - (phi + Math.PI) / (2 * Math.PI)) * 322;
const T = (px, row) => [px / 1024, 1 - row / 512];

class Builder {
  constructor() { this.p = []; this.uv = []; this.i = []; this.n = 0; }
  ring(fn) {
    const start = this.n;
    for (let i = 0; i <= N; i++) { const [q, t] = fn(i); this.p.push(...q); this.uv.push(...t); this.n++; }
    return start;
  }
  strip(a0, b0, flip) {
    for (let i = 0; i < N; i++) {
      const a = a0 + i, b = a0 + i + 1, c = b0 + i, d = b0 + i + 1;
      if (!flip) this.i.push(a, c, b, b, c, d); else this.i.push(a, b, c, b, d, c);
    }
  }
  geo() {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(this.uv, 2));
    g.setIndex(this.i);
    return g;
  }
}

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

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  return tex;
}

export default function make() {
  const tex = makeTexture();
  const kraft = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.92, metalness: 0 });
  const inner = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.95, metalness: 0, side: THREE.DoubleSide });
  const plastic = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.6, metalness: 0 });
  const flapMat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.85, metalness: 0, side: THREE.DoubleSide });

  // ragged torn end: how far each point of the open rim is set back
  const d = [];
  for (let i = 0; i < N; i++) d.push(0.002 + 0.012 * Math.pow(rnd(), 1.5) + 0.004 * Math.abs(Math.sin(i * 1.3)));
  d.push(d[0]);

  const outer = new Builder(), liner = new Builder(), cap = new Builder(), flap = new Builder();

  // outer skin
  const ss = [0, 0.018, 0.05, 0.09, 0.13, 0.17, 0.2, 0.222, 0.24, 0.255, 0.27, 0.285, 0.30, 0.32, 0.35, 0.42, 0.5, 0.58, 0.66, 0.72, 0.752, 0.76];
  const rings = ss.map((s, k) => outer.ring(i => {
    const sv = k === 0 ? d[i] : s, phi = phiOf(i);
    return [pt(sv, phi), [(sv / L) * 1024 / 1024, 1 - rowOf(phi) / 512]];
  }));
  for (let k = 0; k < rings.length - 1; k++) outer.strip(rings[k], rings[k + 1], false);

  // inside of the open end, and the torn rim between skin and inside
  const wall = 0.0022;
  const [iu, iv] = T(100, 490), [cu, cv2] = T(170, 490);
  const ls = [null, 0.03, 0.07, 0.11, 0.14, 0.17];
  const lr = ls.map((s, k) => liner.ring(i => [pt(k === 0 ? d[i] : s, phiOf(i), wall), [iu, iv]]));
  for (let k = 0; k < lr.length - 1; k++) liner.strip(lr[k], lr[k + 1], true);
  // close the inside where it pinches shut
  const fanC = liner.ring(i => { const f = frame(0.17); return [[f.x, f.B, f.z], [iu, iv]]; });
  liner.strip(lr[lr.length - 1], fanC, true);
  const rimA = liner.ring(i => [pt(d[i], phiOf(i)), [cu, cv2]]);
  const rimB = liner.ring(i => [pt(d[i], phiOf(i), wall), [cu, cv2]]);
  liner.strip(rimA, rimB, true);

  // flanged plug left in the far end
  const f1 = frame(L), tx = Math.cos(f1.th), tz = Math.sin(f1.th);
  const [pu, pv] = T(30, 490);
  const prof = [[0.0415, 0], [0.0415, 0.005], [0.039, 0.0062], [0.0345, 0.0062], [0.0345, 0.0035], [0.031, 0.0035], [0.0, 0.0035]];
  const pr = prof.map(([rad, ds]) => cap.ring(i => {
    const phi = phiOf(i), lx = Math.cos(phi) * rad, ly = Math.sin(phi) * rad;
    return [[f1.x + tx * ds - Math.sin(f1.th) * lx, f1.B + ly, f1.z + tz * ds + Math.cos(f1.th) * lx], [pu, pv]];
  }));
  for (let k = 0; k < pr.length - 1; k++) cap.strip(pr[k], pr[k + 1], false);

  // the half-peeled label's free end, curling up off the tube
  const sF = 700 / 1024 * L, FJ = 4, FI = 6;
  const fr = [];
  for (let j = 0; j <= FJ; j++) {
    const t = j / FJ, lift = 0.0008 + 0.03 * t * t;
    const sv = sF + 0.052 * t;
    const base = flap.n;
    for (let i = 0; i <= FI; i++) {
      const phi = -0.4 + (2.3 * i) / FI;
      const sc = 1 + lift / R;
      const [x, y, z] = pt(sv, phi, 0, sc);
      flap.p.push(x, y, z);
      flap.uv.push(...T(700 + 74 * t, rowOf(phi) + 278 - 0)); flap.n++;
    }
    fr.push(base);
  }
  for (let j = 0; j < FJ; j++) for (let i = 0; i < FI; i++) {
    const a = fr[j] + i, b = a + 1, c2 = fr[j + 1] + i, d2 = c2 + 1;
    flap.i.push(a, c2, b, b, c2, d2);
  }

  const parts = [[outer, kraft], [liner, inner], [cap, plastic], [flap, flapMat]].map(([b, m]) => {
    const g = b.geo(); g.computeVertexNormals(); return [g, m];
  });
  // centre on the ground, under the middle
  const box = new THREE.Box3();
  parts.forEach(([g]) => { g.computeBoundingBox(); box.union(g.boundingBox); });
  const cx = (box.min.x + box.max.x) / 2, cz = (box.min.z + box.max.z) / 2, cy = box.min.y;
  const group = new THREE.Group();
  for (const [g, m] of parts) {
    g.translate(-cx, -cy, -cz);
    const mesh = new THREE.Mesh(g, m);
    group.add(mesh);
  }
  group.name = "mailing tube";
  return group;
}
