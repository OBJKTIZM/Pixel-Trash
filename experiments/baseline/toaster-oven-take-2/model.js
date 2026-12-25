import * as THREE from "three";

// Toaster oven, baseline of scout/toaster-oven-take-2. Same size, pose, print and wear.

const W = 0.45, D = 0.33;
const HX = W / 2, HZ = D / 2, CR = 0.025, CA = HX - CR, CZ = HZ - CR;
const Y0 = 0.012, YP = 0.03, YR = 0.258; // YR: the roof, between the detailed model's edge and its lid
const OX0 = -0.185, OX1 = 0.09, OY0 = 0.04, OY1 = 0.235, BACK = -0.14; // door opening, chamber back
const RY = 0.0775, RX0 = -0.178, RX1 = 0.083, RZ0 = 0.03, RZ1 = 0.29, RM = 0.003; // rack
const KX = 0.145, KY = [0.205, 0.15, 0.095];
const SZ = 1024;
// atlas regions [x, y, w, h] in pixels
const R = {
  side: [0, 0, 1024, 256], top: [0, 256, 512, 376], front: [512, 256, 512, 310],
  glass: [512, 566, 512, 310], inner: [0, 632, 512, 200], rack: [0, 834, 512, 188], frame: [512, 876, 256, 48],
  steel: [768, 876, 128, 48], elem: [896, 876, 128, 48], black: [512, 928, 128, 48], knob: [640, 928, 64, 64],
};
function uvf(r, fu, fv) {
  const [x, y, w, h] = R[r];
  return [(x + 1.5 + fu * (w - 3)) / SZ, 1 - (y + 1.5 + fv * (h - 3)) / SZ];
}

// ---------- tiny geometry kit ----------
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const norm = (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

// triangles that share a corner (same place, normal and texture point) share the vertex
class Geo {
  constructor() { this.p = []; this.n = []; this.u = []; this.i = []; this.map = new Map(); }
  v(P, U, N) {
    const key = [...P, ...U, ...N].map((q) => Math.round(q * 1e5)).join();
    let k = this.map.get(key);
    if (k === undefined) { k = this.map.size; this.map.set(key, k); this.p.push(...P); this.n.push(...N); this.u.push(...U); }
    return k;
  }
  tri(P, U, N) {
    const g = cross(sub(P[1], P[0]), sub(P[2], P[0]));
    const o = dot(g, add(add(N[0], N[1]), N[2])) < 0 ? [0, 2, 1] : [0, 1, 2];
    for (const i of o) this.i.push(this.v(P[i], U[i], N[i]));
  }
  quad(P, U, N) {
    if (typeof N[0] === "number") N = [N, N, N, N];
    this.tri([P[0], P[1], P[2]], [U[0], U[1], U[2]], [N[0], N[1], N[2]]);
    this.tri([P[0], P[2], P[3]], [U[0], U[2], U[3]], [N[0], N[2], N[3]]);
  }
  // a flat face, n - 2 triangles
  face(P, U, N) { for (let i = 1; i < P.length - 1; i++) this.tri([P[0], P[i], P[i + 1]], [U[0], U[i], U[i + 1]], [N, N, N]); }
  mesh(mat, name) {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(this.u, 2));
    g.setIndex(this.i);
    const m = new THREE.Mesh(g, mat);
    m.name = name;
    return m;
  }
}
const UQ = (reg) => [[0, 1], [1, 1], [1, 0], [0, 0]].map(([a, b]) => uvf(reg, a, b));

// rounded-rectangle plan, 2 pieces per corner. s is the distance round the detailed model's
// 4-piece plan, so the print stays where it was
function plan(inset) {
  const r = CR - inset, pts = [];
  const corners = [[CA, CZ, 90, 0], [CA, -CZ, 0, -90], [-CA, -CZ, -90, -180], [-CA, CZ, 180, 90]];
  let s = 0, last = null;
  for (const [cx, cz, a0, a1] of corners) {
    for (let k = 0; k <= 4; k++) {
      const a = ((a0 + (a1 - a0) * k / 4) * Math.PI) / 180;
      const p = { x: cx + r * Math.cos(a), z: cz + r * Math.sin(a), nx: Math.cos(a), nz: Math.sin(a) };
      if (last) s += Math.hypot(p.x - last.x, p.z - last.z);
      p.s = s; last = p;
      if (k % 2 === 0) pts.push(p);
    }
  }
  pts.around = s + Math.hypot(pts[0].x - last.x, pts[0].z - last.z);
  return pts;
}
// upright walls; an open one leaves out the front, last point back to first
function walls(g, pts, closed, y0, y1, reg) {
  const n = pts.length, segs = closed ? n : n - 1;
  const tot = closed ? pts.around : pts[n - 1].s;
  for (let i = 0; i < segs; i++) {
    const a = pts[i], b = pts[(i + 1) % n];
    const ua = a.s / tot, ub = (i + 1 === n ? pts.around : b.s) / tot;
    g.quad([[a.x, y0, a.z], [b.x, y0, b.z], [b.x, y1, b.z], [a.x, y1, a.z]],
      [uvf(reg, ua, 1), uvf(reg, ub, 1), uvf(reg, ub, 0), uvf(reg, ua, 0)],
      [[a.nx, 0, a.nz], [b.nx, 0, b.nz], [b.nx, 0, b.nz], [a.nx, 0, a.nz]]);
  }
}
function lid(g, pts, y, up, reg) {
  g.face(pts.map((p) => [p.x, y, p.z]), pts.map((p) => uvf(reg, (p.x + HX) / W, (p.z + HZ) / D)), [0, up ? 1 : -1, 0]);
}

// a prism through rings of matching points. dirs: each corner's outward direction. faces: which sides
// to build. lean: how far a corner's normal turns back to its flat face
function prism(g, rings, dirs, faces, reg, lean) {
  const n = dirs.length;
  for (let k = 0; k + 1 < rings.length; k++) for (const i of faces) {
    const j = (i + 1) % n, f = norm(add(dirs[i], dirs[j]));
    const ni = norm(add(mul(dirs[i], 1 - lean), mul(f, lean))), nj = norm(add(mul(dirs[j], 1 - lean), mul(f, lean)));
    g.quad([rings[k][i], rings[k][j], rings[k + 1][j], rings[k + 1][i]],
      [uvf(reg, i / n, 0), uvf(reg, (i + 1) / n, 0), uvf(reg, (i + 1) / n, 1), uvf(reg, i / n, 1)], [ni, nj, nj, ni]);
  }
}
// cross-section directions at the given angles in the plane of axes u and v
const section = (u, v, degs) => degs.map((d) => add(mul(u, Math.cos(d * Math.PI / 180)), mul(v, Math.sin(d * Math.PI / 180))));
const ring = (c, dirs, r) => dirs.map((d) => add(c, mul(d, r)));
const X = [1, 0, 0], Y = [0, 1, 0], Z = [0, 0, 1];

// ---------- the texture ----------
function rng(seed) { let s = seed >>> 0; return () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

function paint() {
  const c = document.createElement("canvas");
  c.width = c.height = SZ;
  const x = c.getContext("2d");
  const rnd = rng(11);
  const region = (name, fn) => { const [rx, ry, rw, rh] = R[name]; x.save(); x.beginPath(); x.rect(rx, ry, rw, rh); x.clip(); x.translate(rx, ry); fn(rw, rh); x.restore(); };
  const blot = (px, py, r, rgb, a) => {
    const g = x.createRadialGradient(px, py, 0, px, py, r);
    g.addColorStop(0, `rgba(${rgb},${a})`); g.addColorStop(1, `rgba(${rgb},0)`);
    x.fillStyle = g; x.fillRect(px - r, py - r, r * 2, r * 2);
  };
  const steel = (w, h, hi = "#8a8d8f", lo = "#6c6f72") => {
    const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, hi); g.addColorStop(1, lo);
    x.fillStyle = g; x.fillRect(0, 0, w, h);
    for (let i = 0; i < w * h / 160; i++) {
      x.strokeStyle = rnd() < 0.5 ? "rgba(255,255,255,0.035)" : "rgba(0,0,0,0.045)";
      x.lineWidth = 1; const px = rnd() * w, py = rnd() * h; x.beginPath(); x.moveTo(px, py); x.lineTo(px + 20 + rnd() * 160, py); x.stroke();
    }
  };
  const scratches = (w, h, n) => {
    for (let i = 0; i < n; i++) {
      x.strokeStyle = rnd() < 0.6 ? "rgba(235,235,235,0.14)" : "rgba(30,30,30,0.16)";
      x.lineWidth = 1; const px = rnd() * w, py = rnd() * h, a = rnd() * Math.PI, l = 10 + rnd() * 50;
      x.beginPath(); x.moveTo(px, py); x.lineTo(px + Math.cos(a) * l, py + Math.sin(a) * l); x.stroke();
    }
  };
  const grease = (w, h, n, amax = 0.22) => { for (let i = 0; i < n; i++) blot(rnd() * w, rnd() * h, 20 + rnd() * Math.min(w, h) * 0.25, "112,80,30", 0.06 + rnd() * amax); };
  // rust: small low-opacity dabs, dark umber at the heart, browner-orange at the rim, orange only as flecks
  const dab = (px, py, r, a, t) => {
    const k = Math.min(1, t);
    const R = Math.round(90 + 48 * k), G = Math.round(58 + 32 * k), B = Math.round(34 + 16 * k);
    x.fillStyle = `rgba(${R},${G},${B},${a})`;
    x.beginPath(); x.ellipse(px, py, r, r * (0.6 + rnd() * 0.6), rnd() * 3, 0, 7); x.fill();
  };
  const gauss = () => (rnd() + rnd() + rnd() - 1.5) / 1.5;
  // a ragged patch growing from a point; bias pulls it along an edge (ex, ey = stretch)
  const patch = (cx, cy, rx, ry, n = 160, sag = 0) => {
    for (let i = 0; i < n; i++) {
      const gx = gauss(), gy = gauss(), d = Math.min(1, Math.hypot(gx, gy));
      if (rnd() < d * d * 0.7) continue; // ragged: thin out toward the rim
      const px = cx + gx * rx, py = cy + gy * ry + (gy > 0 ? gy * sag : 0);
      dab(px, py, 1 + rnd() * 3.2, 0.1 + (1 - d) * 0.22, d * 1.1 + rnd() * 0.25);
      if (rnd() < 0.05) { x.fillStyle = `rgba(176,96,38,${0.45 + rnd() * 0.3})`; x.fillRect(px, py, 1 + rnd() * 1.5, 1 + rnd() * 1.5); }
      if (rnd() < 0.14) { x.fillStyle = "rgba(40,24,14,0.5)"; x.fillRect(px, py, 1, 1); } // pitting
    }
  };
  // streak running down from (px, py): wider and darker at the top, fading out
  const streak = (px, py, len, wid = 3) => {
    for (let s = 0; s < len; s += 1.5) {
      const f = s / len, wx = px + Math.sin(s * 0.09 + px) * 1.2;
      for (let k = 0; k < 2; k++) dab(wx + (rnd() - 0.5) * wid * (1 - f * 0.7), py + s, 0.6 + rnd() * wid * 0.5 * (1 - f * 0.6), 0.16 * (1 - f) * (1 - f) + 0.01, 0.3 + (1 - f) * 0.5);
    }
  };
  // a run of patches along an edge: along y = ey from x0 to x1, with streaks hanging below (dir 1) or none
  const edgeRust = (x0, x1, ey, rise, dir, density = 1) => {
    for (let px = x0; px < x1; px += 6 + rnd() * 26) {
      const m = Math.pow(rnd(), 1.6);
      if (m < 0.25 / density) continue;
      patch(px, ey, 8 + m * 26, rise * (0.5 + m), Math.round(30 + m * 90), 0);
      if (dir && rnd() < 0.5) streak(px + (rnd() - 0.5) * 16, ey - rise * 0.3, 18 + m * 60, 2 + m * 3);
    }
  };
  // a paint chip: irregular lifted flake with rust inside, thin pale edge
  const chip = (cx, cy, r) => {
    const pts = []; for (let i = 0; i < 9; i++) { const a = i / 9 * 6.28; pts.push([cx + Math.cos(a) * r * (0.6 + rnd() * 0.7), cy + Math.sin(a) * r * (0.5 + rnd() * 0.6)]); }
    x.beginPath(); pts.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b))); x.closePath();
    x.fillStyle = "rgba(70,44,26,0.55)"; x.fill();
    x.strokeStyle = "rgba(170,166,150,0.4)"; x.lineWidth = 1; x.stroke();
    patch(cx, cy, r * 0.6, r * 0.5, 40, 0);
  };
  // fine pitting and a brown haze near an edge, for bare chrome
  const haze = (x0, x1, y0, y1, n) => {
    for (let i = 0; i < n; i++) {
      const px = x0 + rnd() * (x1 - x0), py = y0 + (y1 - y0) * Math.pow(rnd(), 1.8);
      x.fillStyle = `rgba(${90 + rnd() * 40 | 0},${56 + rnd() * 25 | 0},32,${0.12 + rnd() * 0.3})`; x.fillRect(px, py, 1 + rnd() * 1.5, 1 + rnd() * 1.5);
    }
  };
  const drips = (w, h, n, rgb = "100,70,30") => {
    for (let i = 0; i < n; i++) {
      x.strokeStyle = `rgba(${rgb},${0.15 + rnd() * 0.2})`; x.lineCap = "round"; x.lineWidth = 2 + rnd() * 4;
      const px = rnd() * w, py = rnd() * h * 0.6; x.beginPath(); x.moveTo(px, py); x.lineTo(px + (rnd() - 0.5) * 4, py + 15 + rnd() * 70); x.stroke();
    }
  };

  region("side", (w, h) => {
    steel(w, h);
    for (const cu of [0.16, 0.5, 0.84]) {
      const cx = cu * w, sw = cu === 0.5 ? 110 : 80;
      for (let r = 0; r < 6; r++) { x.fillStyle = "rgba(18,18,18,0.8)"; x.fillRect(cx - sw / 2, 36 + r * 14, sw, 4); x.fillStyle = "rgba(255,255,255,0.15)"; x.fillRect(cx - sw / 2, 41 + r * 14, sw, 1); }
    }
    grease(w, h, 40); drips(w, h, 30); scratches(w, h, 70);
    // rust: bottom edge and feet, under the vents, at the corner seams
    haze(0, w, h - 40, h, 500); edgeRust(0, w, h - 3, 14, 1, 1.1);
    for (const cu of [0.16, 0.5, 0.84]) { const cx = cu * w, sw = cu === 0.5 ? 110 : 80; patch(cx + sw / 2, 118, 10, 8, 50); streak(cx + sw / 2 - 4, 120, 70, 4); streak(cx - sw / 2 + 6, 121, 40, 3); }
    for (const cu of [0.25, 0.5, 0.75, 1]) { haze(cu * w - 8, cu * w + 8, 0, h, 90); patch(cu * w - 3, h - 30, 6, 30, 60); streak(cu * w, 30, 120, 2.5); }
    // dent shading
    blot(0.7 * w, 0.55 * h, 40, "40,40,40", 0.2); blot(0.35 * w, 0.4 * h, 30, "230,230,230", 0.12);
    x.fillStyle = "#2c2d2f"; x.fillRect(0, 0, w, 5.5);
  });
  region("top", (w, h) => {
    steel(w, h, "#93979a", "#777a7e");
    for (let r = 0; r < 3; r++) for (let k = 0; k < 14; k++) { x.fillStyle = "rgba(18,18,18,0.8)"; x.fillRect(w / 2 - 210 + k * 30, 90 + r * 22, 18, 5); }
    grease(w, h, 36, 0.28); scratches(w, h, 60);
    // rust: along the rim seam and corners, ends of vent slots
    haze(0, w, h - 36, h, 260); haze(0, w, 0, 30, 200); haze(0, 30, 0, h, 200); haze(w - 30, w, 0, h, 160);
    edgeRust(30, w - 30, h - 14, 9, 0, 0.8); edgeRust(60, w - 120, 16, 8, 0, 0.6);
    patch(18, h - 18, 22, 18, 120); patch(w - 18, h - 20, 18, 16, 90); patch(20, 22, 14, 12, 70);
    for (let k = 0; k < 14; k += 3) patch(w / 2 - 210 + k * 30 + 9, 118, 7, 6, 24);
    blot(150, 250, 70, "30,20,10", 0.35); blot(380, 280, 45, "30,20,10", 0.25);
    // the lid's dark seam
    x.strokeStyle = "rgba(40,38,36,0.42)"; x.lineWidth = 5; x.beginPath(); x.roundRect(14, 14, w - 28, h - 28, 15); x.stroke();
  });
  region("front", (w, h) => {
    steel(w, h, "#8f9295", "#74777b");
    const px0 = 0.725 * w;
    x.fillStyle = "#26272a"; x.fillRect(px0, 0, w - px0, h);
    x.fillStyle = "rgba(255,255,255,0.12)"; x.fillRect(px0, 0, 2, h);
    // knob scales
    const cx = 0.8625 * w, ys = KY.map((y) => (YR - y) / (YR - YP) * h);
    const labels = ["TEMP", "MODE", "TIMER"];
    x.fillStyle = "rgba(225,225,220,0.78)"; x.strokeStyle = "rgba(225,225,220,0.78)";
    x.textAlign = "center"; x.font = "bold 11px Arial";
    ys.forEach((cy, i) => {
      for (let t = 0; t <= 10; t++) {
        const a = (-225 + t * 27) * Math.PI / 180, r0 = 26, r1 = t % 5 === 0 ? 34 : 31;
        x.lineWidth = 1.5; x.beginPath(); x.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0); x.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1); x.stroke();
      }
      x.fillText(labels[i], cx, cy + 46);
    });
    x.font = "bold 9px Arial"; x.fillText("200", cx - 30, ys[0] + 34); x.fillText("450", cx + 30, ys[0] + 34);
    x.fillText("BAKE", cx - 32, ys[1] - 25); x.fillText("BROIL", cx + 32, ys[1] - 25);
    x.fillText("0", cx - 30, ys[2] + 34); x.fillText("30", cx + 30, ys[2] + 34);
    // dead lamp
    x.fillStyle = "#4a1c1a"; x.beginPath(); x.arc(px0 + 20, 16, 5, 0, 7); x.fill();
    // grease, rust, dirt
    grease(w, h, 30, 0.3); drips(w, h, 25); scratches(w, h, 80);
    // rust: the bottom edge, the door's hinge line, the case corner; chips on the dark panel
    haze(0, 0.725 * w, h - 34, h, 380); edgeRust(0, 0.725 * w, h - 3, 13, 1, 1);
    haze(0, 0.725 * w, 0.8 * h, 0.84 * h, 260); edgeRust(10, 0.725 * w - 10, 0.835 * h, 7, 1, 0.5);
    haze(0, 24, 0, h, 150); patch(8, h - 24, 12, 24, 80); streak(10, h - 70, 60, 3);
    chip(px0 + 14, h - 16, 9); chip(w - 22, h - 10, 7); chip(px0 + 90, 8, 6); patch(px0 + 14, h - 16, 12, 10, 40); streak(px0 + 16, h - 14, 20, 2);
    blot(px0 + 70, h - 20, 60, "60,50,30", 0.35); blot(40, h - 10, 40, "60,40,20", 0.3);
    // the knobs' 4 mm skirts, painted
    ys.forEach((cy) => {
      x.fillStyle = "rgba(0,0,0,0.45)"; x.beginPath(); x.ellipse(cx, cy + 3, 27, 29, 0, 0, 7); x.fill();
      x.fillStyle = "#141416"; x.beginPath(); x.ellipse(cx, cy, 0.021 / (2 * CA) * w, 0.021 / (YR - YP) * h, 0, 0, 7); x.fill();
      x.strokeStyle = "rgba(160,160,155,0.55)"; x.lineWidth = 2; x.beginPath(); x.ellipse(cx, cy, 25, 27, 0, 3.4, 5.4); x.stroke();
    });
    x.fillStyle = "rgba(0,0,0,0.25)"; x.fillRect(0, 0.093 * h - 1, 0.725 * w, 2);
    x.fillStyle = "#2c2d2f"; x.fillRect(0, 0, w, 6);
  });
  region("glass", (w, h) => {
    x.fillStyle = "rgba(34,40,40,0.42)"; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 14; i++) blot(rnd() * w, rnd() * h, 25 + rnd() * 80, "110,80,30", 0.12 + rnd() * 0.18);
    blot(w * 0.5, h * 0.95, 160, "20,15,10", 0.45); blot(w * 0.05, h * 0.9, 80, "20,15,10", 0.35);
    blot(w * 0.3, h * 0.2, 90, "255,255,255", 0.12);
    // cracks radiating from an impact near the chipped corner
    const ix = 0.78 * w, iy = 0.66 * h;
    x.lineCap = "round"; x.lineJoin = "round";
    const crack = (ang, len, wid, a) => {
      x.strokeStyle = `rgba(240,245,245,${a})`; x.lineWidth = wid; x.beginPath();
      let px = ix, py = iy, an = ang; x.moveTo(px, py);
      for (let s = 0; s < len; s += 18) { an += (rnd() - 0.5) * 0.5; px += Math.cos(an) * 18; py += Math.sin(an) * 18; x.lineTo(px, py); }
      x.stroke();
    };
    for (let k = 0; k < 11; k++) crack((k / 11) * Math.PI * 2 + rnd() * 0.4, 120 + rnd() * 340, 3.2, 0.92);
    for (let k = 0; k < 6; k++) crack(rnd() * 6.28, 60 + rnd() * 110, 1.4, 0.7);
    for (let ring = 1; ring <= 2; ring++) {
      x.strokeStyle = "rgba(240,245,245,0.7)"; x.lineWidth = 1.6; x.beginPath();
      for (let k = 0; k <= 16; k++) { const a = k / 16 * 6.28, rr = ring * 55 + rnd() * 8; const px = ix + Math.cos(a) * rr, py = iy + Math.sin(a) * rr; k ? x.lineTo(px, py) : x.moveTo(px, py); }
      x.stroke();
    }
    x.fillStyle = "rgba(255,255,255,0.35)"; x.beginPath(); x.arc(ix, iy, 9, 0, 7); x.fill();
  });
  region("inner", (w, h) => {
    x.fillStyle = "#3a3733"; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 40; i++) blot(rnd() * w, rnd() * h, 15 + rnd() * 60, "95,65,25", 0.1 + rnd() * 0.3);
    for (let i = 0; i < 14; i++) blot(rnd() * w, rnd() * h, 10 + rnd() * 30, "8,6,4", 0.3 + rnd() * 0.4);
    for (let i = 0; i < 300; i++) { x.fillStyle = rnd() < 0.5 ? "rgba(20,15,10,0.4)" : "rgba(150,140,125,0.25)"; x.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 2, 1 + rnd() * 2); }
    drips(w, h, 20);
  });
  region("frame", (w, h) => {
    x.fillStyle = "#2c2d2f"; x.fillRect(0, 0, w, h); scratches(w, h, 40);
    blot(w * 0.3, h / 2, 40, "110,80,35", 0.18); patch(w * 0.8, h * 0.8, 16, 8, 40); patch(8, h * 0.5, 8, 10, 30);
  });
  region("steel", (w, h) => { x.fillStyle = "#8c8d89"; x.fillRect(0, 0, w, h); patch(w * 0.7, h / 2, 14, 8, 40); });
  region("elem", (w, h) => { x.fillStyle = "#5c4a3e"; x.fillRect(0, 0, w, h); blot(w * 0.3, h / 2, 20, "20,10,5", 0.6); patch(w * 0.8, h / 2, 14, 8, 30); });
  region("black", (w, h) => { x.fillStyle = "#1c1c1e"; x.fillRect(0, 0, w, h); scratches(w, h, 30); blot(w / 2, h / 2, 30, "100,80,40", 0.15); });
  region("knob", (w, h) => {
    x.fillStyle = "#222224"; x.fillRect(0, 0, w, h);
    x.strokeStyle = "rgba(235,235,230,0.85)"; x.lineWidth = 4; x.lineCap = "round"; x.beginPath(); x.moveTo(w / 2, h / 2); x.lineTo(w / 2, 8); x.stroke();
    blot(w * 0.7, h * 0.7, 18, "110,85,45", 0.25);
  });
  // the rack's inner wires, cut out: u runs along z, v across x, in millimetres
  region("rack", (w, h) => {
    const lx = (RX1 - RX0) * 1000, lz = (RZ1 - RZ0) * 1000, m = RM * 1000;
    // the gaps keep the wire's colour under the cut, so the edges don't darken
    x.fillStyle = "rgba(140,141,137,0.1)"; x.fillRect(0, 0, w, h);
    x.scale(w / (lz + 2 * m), h / (lx + 2 * m)); x.translate(m, m);
    x.fillStyle = "#8c8d89";
    for (let i = 0; i < 8; i++) x.fillRect(-m, lx * i / 7 - 2.2, lz + 2 * m, 4.4);
    for (let k = 0; k < 7; k++) x.fillRect(lz * k / 6 - 2.5, -m, 5, lx + 2 * m);
    for (let i = 0; i < 8; i++) for (let k = 0; k < 14; k++) {
      x.fillStyle = `rgba(${96 + rnd() * 50 | 0},${60 + rnd() * 30 | 0},34,${0.35 + rnd() * 0.4})`;
      x.fillRect(lz * (0.5 + (rnd() - 0.5) * 0.24), lx * i / 7 - 2 + rnd() * 2.5, 2 + rnd() * 3, 1.5 + rnd() * 1.5);
    }
  });
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.generateMipmaps = false;
  t.minFilter = THREE.LinearFilter;
  t.magFilter = THREE.LinearFilter;
  return t;
}


// ---------- the model ----------
export default function make(step) {
  if (step === "under") return null;
  const tex = paint();
  const matO = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.58, metalness: 0.2 });
  const matG = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.15, metalness: 0, transparent: true, depthWrite: false, side: THREE.DoubleSide });
  const matR = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.58, metalness: 0.2, alphaTest: 0.5, side: THREE.DoubleSide });
  const root = new THREE.Group();
  root.name = "toaster oven";

  // body: walls, roof, ledge over the plinth, front face with the door opening
  const body = new Geo(), full = plan(0), plinth = plan(0.008);
  walls(body, full, false, YP, YR, "side");
  lid(body, full, YR, true, "top");
  lid(body, full, YP, false, "frame");
  {
    const m = (p) => uvf("front", (p[0] + CA) / (2 * CA), (YR - p[1]) / (YR - YP));
    const o = [[-CA, YP, HZ], [CA, YP, HZ], [CA, YR, HZ], [-CA, YR, HZ]];
    const h = [[OX0, OY0, HZ], [OX1, OY0, HZ], [OX1, OY1, HZ], [OX0, OY1, HZ]];
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4, P = [o[i], o[j], h[j], h[i]];
      body.quad(P, P.map(m), Z);
    }
  }
  walls(body, plinth, true, Y0, YP, "frame");
  lid(body, plinth, Y0, false, "frame");
  root.add(body.mesh(matO, "body"));

  // the dark inside
  const ch = new Geo();
  const inner = (P, n) => ch.quad(P, UQ("inner"), n);
  inner([[OX0, OY0, BACK], [OX1, OY0, BACK], [OX1, OY1, BACK], [OX0, OY1, BACK]], Z);
  inner([[OX0, OY0, BACK], [OX0, OY0, HZ], [OX0, OY1, HZ], [OX0, OY1, BACK]], X);
  inner([[OX1, OY0, HZ], [OX1, OY0, BACK], [OX1, OY1, BACK], [OX1, OY1, HZ]], [-1, 0, 0]);
  inner([[OX0, OY1, HZ], [OX1, OY1, HZ], [OX1, OY1, BACK], [OX0, OY1, BACK]], [0, -1, 0]);
  inner([[OX0, OY0, BACK], [OX1, OY0, BACK], [OX1, OY0, HZ], [OX0, OY0, HZ]], Y);
  root.add(ch.mesh(matO, "chamber"));

  // rack rails: top, inner side and front end
  const rl = new Geo(), ry0 = 0.065, ry1 = 0.075, z1 = HZ - 0.004;
  for (const [wall, edge] of [[OX0, -0.172], [OX1, 0.077]]) {
    rl.quad([[wall, ry1, BACK], [edge, ry1, BACK], [edge, ry1, z1], [wall, ry1, z1]], UQ("frame"), Y);
    rl.quad([[edge, ry0, BACK], [edge, ry0, z1], [edge, ry1, z1], [edge, ry1, BACK]], UQ("frame"), [wall < edge ? 1 : -1, 0, 0]);
    rl.quad([[wall, ry0, z1], [edge, ry0, z1], [edge, ry1, z1], [wall, ry1, z1]], UQ("frame"), Z);
  }
  root.add(rl.mesh(matO, "rails"));

  // heating elements: 3-sided, the side against the roof or floor left out
  const el = new Geo();
  for (const [y, z, degs, faces] of [[0.228, 0.07, [30, 150, 270], [1, 2]], [0.228, -0.06, [30, 150, 270], [1, 2]],
    [0.053, 0.07, [90, 210, 330], [0, 2]], [0.053, -0.06, [90, 210, 330], [0, 2]]]) {
    const d = section(Z, Y, degs);
    prism(el, [ring([OX0, y, z], d, 0.0048), ring([OX1, y, z], d, 0.0048)], d, faces, "elem", 0.3);
  }
  root.add(el.mesh(matO, "elements"));

  // wire rack, slid half out, lifts off: one cut-out sheet, real wire on the three free edges
  const rk = new Geo(), ys = RY + 0.0012;
  rk.quad([[RX0 - RM, ys, RZ0 - RM], [RX0 - RM, ys, RZ1 + RM], [RX1 + RM, ys, RZ1 + RM], [RX1 + RM, ys, RZ0 - RM]],
    [uvf("rack", 0, 0), uvf("rack", 1, 0), uvf("rack", 1, 1), uvf("rack", 0, 1)], Y);
  for (const x of [RX0, RX1]) {
    const d = section(X, Y, [330, 90, 210]);
    prism(rk, [ring([x, RY + 0.0005, RZ0 - RM], d, 0.0032), ring([x, RY + 0.0005, RZ1 + RM], d, 0.0032)], d, [0, 1], "steel", 0.4);
  }
  {
    const d = section(Z, Y, [330, 90, 210]);
    prism(rk, [ring([RX0 - RM, RY + 0.0018, RZ1], d, 0.0031), ring([RX1 + RM, RY + 0.0018, RZ1], d, 0.0031)], d, [0, 1], "steel", 0.4);
  }
  // the inner wires also stand up as flat strips, so they still show nearly edge-on
  for (let k = 1; k < 6; k++) {
    const z = RZ0 + (RZ1 - RZ0) * k / 6, a = RY + 0.0012, b = RY + 0.0048;
    rk.quad([[RX0, a, z], [RX1, a, z], [RX1, b, z], [RX0, b, z]],
      [uvf("steel", 0, 0.6), uvf("steel", 0.5, 0.6), uvf("steel", 0.5, 0.4), uvf("steel", 0, 0.4)], norm([0, 1, 1]));
  }
  for (let i = 1; i < 7; i++) {
    const x = RX0 + (RX1 - RX0) * i / 7, a = RY - 0.0012, b = RY + 0.0022;
    rk.quad([[x, a, RZ0], [x, a, RZ1], [x, b, RZ1], [x, b, RZ0]],
      [uvf("steel", 0, 0.6), uvf("steel", 0.5, 0.6), uvf("steel", 0.5, 0.4), uvf("steel", 0, 0.4)], norm([x < -0.0475 ? -1 : 1, 1, 0]));
  }
  const rack = new THREE.Group();
  rack.name = "rack";
  rack.add(rk.mesh(matR, "rack wires"));
  root.add(rack);

  // feet
  const ft = new Geo(), fd = section(X, Z, [54, 126, 198, 270, 342]);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const c = [sx * 0.175, 0, sz * 0.115], low = ring(c, fd, 0.019);
    prism(ft, [low, ring([c[0], Y0, c[2]], fd, 0.019)], fd, [0, 1, 2, 3, 4], "black", 0);
    ft.face(low, fd.map((d) => uvf("black", 0.5 + 0.5 * d[0], 0.5 + 0.5 * d[2])), [0, -1, 0]);
  }
  root.add(ft.mesh(matO, "feet"));

  // control knobs, the lowest snapped to a stub
  const kn = new Geo();
  const knob = (y, len, r0, r1, sides, ang) => {
    const ts = Array.from({ length: sides }, (_, i) => (i / sides) * Math.PI * 2);
    const d = ts.map((t) => [-Math.cos(t), -Math.sin(t), 0]);
    const end = ring([KX, y, HZ + len], d, r1);
    prism(kn, [ring([KX, y, HZ], d, r0), end], d, ts.map((_, i) => i), "knob", 0);
    kn.face(end, ts.map((t) => uvf("knob", 0.5 + 0.5 * Math.cos(t + ang), 0.5 + 0.5 * Math.sin(t + ang))), Z);
  };
  knob(KY[0], 0.024, 0.0182, 0.0162, 8, 0.9);
  knob(KY[1], 0.024, 0.0182, 0.0162, 8, -1.3);
  knob(KY[2], 0.01, 0.0088, 0.0085, 5, 0);
  root.add(kn.mesh(matO, "knobs"));

  // cut power cord and its boot
  const cd = new Geo();
  {
    const d = section(X, Y, [90, 210, 330]), c = [-0.14, 0.075, -HZ];
    const end = ring([c[0], c[1], -HZ - 0.022], d, 0.0108);
    prism(cd, [ring(c, d, 0.0108), end], d, [0, 1, 2], "black", 0.4);
    cd.face(end, UQ("black"), [0, 0, -1]);
    // two straight runs that share a slanted cut at the bend
    const A = [-0.14, 0.075, -HZ - 0.018], J = [-0.14, 0.075, -HZ - 0.075], E = [-0.128, 0.04, -HZ - 0.12];
    const d1 = [0, 0, -1], d2 = norm(sub(E, J)), m = norm(add(d1, d2)), rr = 0.0054;
    const mid = d.map((q) => add(J, add(mul(q, rr), mul(d1, -dot(q, m) * rr / dot(d1, m)))));
    const tip = mid.map((p) => add(p, mul(d2, dot(sub(E, p), d2))));
    prism(cd, [ring(A, d, rr), mid, tip], d, [0, 1, 2], "black", 0.4);
    cd.face(tip, UQ("black").slice(0, 3), d2);
  }
  root.add(cd.mesh(matO, "cord"));

  // door: hinged on the bottom edge, hanging open 30 degrees
  const dg = new Geo(), gl = new Geo();
  const DX = 0.1375, GX = 0.1125, T = -0.016;
  const out = [[-DX, 0], [DX, 0], [DX, 0.195], [-DX, 0.195]];
  const hole = [[-GX, 0.03], [GX, 0.03], [GX, 0.17], [-GX, 0.17]];
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4, bar = [out[i], out[j], hole[j], hole[i]];
    const xs = bar.map((p) => p[0]), yy = bar.map((p) => p[1]);
    const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...yy), y1 = Math.max(...yy);
    const uv = bar.map(([x, y]) => uvf("frame", (x - x0) / (x1 - x0), (y1 - y) / (y1 - y0)));
    dg.quad(bar.map(([x, y]) => [x, y, 0]), uv, Z);
    dg.quad(bar.map(([x, y]) => [x, y, T]), uv, [0, 0, -1]);
    const side = [[0, -1, 0], [1, 0, 0], [0, 1, 0], [-1, 0, 0]][i];
    for (const [loop, s] of [[out, 1], [hole, -1]]) {
      const a = loop[i], b = loop[j];
      dg.quad([[a[0], a[1], T], [b[0], b[1], T], [b[0], b[1], 0], [a[0], a[1], 0]], UQ("frame"), mul(side, s));
    }
  }
  for (const x of [-0.105, 0.105]) {
    const d = section(X, Y, [90, 210, 330]);
    prism(dg, [ring([x, 0.182, 0], d, 0.0085), ring([x, 0.182, 0.03], d, 0.0085)], d, [0, 1, 2], "black", 0.4);
  }
  {
    // turned against the door's tilt, so the ends read round from the side
    const d = section(Z, Y, [48, 120, 192, 264, 336]);
    const a = ring([-0.12, 0.182, 0.03], d, 0.0081), b = ring([0.12, 0.182, 0.03], d, 0.0081);
    prism(dg, [a, b], d, [0, 1, 2, 3, 4], "black", 0.3);
    const cap = d.map((q) => uvf("black", 0.5 + 0.5 * q[1], 0.5 + 0.5 * q[2]));
    dg.face(a, cap, [-1, 0, 0]);
    dg.face(b, cap, [1, 0, 0]);
  }
  const gp = [[-GX, 0.03], [0.06, 0.03], [GX, 0.08], [GX, 0.17], [-GX, 0.17]]; // lower right corner chipped off
  gl.face(gp.map(([x, y]) => [x, y, -0.006]), gp.map(([x, y]) => uvf("glass", (x + GX) / (2 * GX), (0.17 - y) / 0.14)), Z);
  const door = new THREE.Group();
  door.name = "door";
  door.add(dg.mesh(matO, "door frame"), gl.mesh(matG, "glass"));
  door.position.set((OX0 + OX1) / 2, OY0, HZ);
  door.rotation.x = (30 * Math.PI) / 180;
  root.add(door);

  return root;
}
