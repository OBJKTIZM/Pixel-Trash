import * as THREE from "three";

// Toaster oven, found junk. 450 x 330 x 260 mm closed body; door hanging open 30 degrees,
// rack slid half out, glass cracked and chipped, grease stained, power cord cut short.

const W = 0.45, D = 0.33, H = 0.26;
const HX = W / 2, HZ = D / 2, CR = 0.025, CA = HX - CR, CZ = HZ - CR;
const SZ = 1024;
// atlas regions [x, y, w, h] in pixels
const R = {
  side: [0, 0, 1024, 256], top: [0, 256, 512, 376], front: [512, 256, 512, 310],
  glass: [512, 566, 512, 310], inner: [0, 632, 512, 200], frame: [512, 876, 256, 48],
  steel: [0, 850, 128, 48], elem: [128, 850, 128, 48], black: [256, 850, 128, 48], knob: [384, 850, 64, 64],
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

class Geo {
  constructor() { this.p = []; this.n = []; this.u = []; this.count = 0; }
  tri(P, U, N) {
    const g = cross(sub(P[1], P[0]), sub(P[2], P[0]));
    const hint = add(add(N[0], N[1]), N[2]);
    let o = [0, 1, 2];
    if (dot(g, hint) < 0) o = [0, 2, 1];
    for (const i of o) { this.p.push(...P[i]); this.n.push(...N[i]); this.u.push(...U[i]); }
    this.count++;
  }
  quad(P, U, N) {
    if (N.length === 3 && typeof N[0] === "number") N = [N, N, N, N];
    this.tri([P[0], P[1], P[2]], [U[0], U[1], U[2]], [N[0], N[1], N[2]]);
    this.tri([P[0], P[2], P[3]], [U[0], U[2], U[3]], [N[0], N[2], N[3]]);
  }
  mesh(mat) {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(this.u, 2));
    return new THREE.Mesh(g, mat);
  }
}

function box(g, x0, x1, y0, y1, z0, z1, reg) {
  const F = [
    [[x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [1, 0, 0]],
    [[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], [-1, 0, 0]],
    [[x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], [0, 1, 0]],
    [[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], [0, -1, 0]],
    [[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], [0, 0, 1]],
    [[x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], [0, 0, -1]],
  ];
  const U = [[0, 1], [1, 1], [1, 0], [0, 0]].map(([a, b]) => uvf(reg, a, b));
  for (const f of F) g.quad([f[0], f[1], f[2], f[3]], U, f[4]);
}

// cylinder / prism between two points. o: capStart, capEnd, capReg, capAngle
function cyl(g, a, b, r, sides, reg, o = {}) {
  const d = sub(b, a), dn = norm(d);
  const h = Math.abs(dn[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
  const u = norm(cross(dn, h)), v = cross(dn, u);
  const dirs = [];
  for (let i = 0; i < sides; i++) {
    const t = (i / sides) * Math.PI * 2 + (o.rot || 0);
    dirs.push(add(mul(u, Math.cos(t)), mul(v, Math.sin(t))));
  }
  for (let i = 0; i < sides; i++) {
    const j = (i + 1) % sides;
    const A = add(a, mul(dirs[i], r)), B = add(a, mul(dirs[j], r));
    const C = add(b, mul(dirs[j], r)), Dd = add(b, mul(dirs[i], r));
    g.quad([A, B, C, Dd], [uvf(reg, i / sides, 0), uvf(reg, (i + 1) / sides, 0), uvf(reg, (i + 1) / sides, 1), uvf(reg, i / sides, 1)],
      [dirs[i], dirs[j], dirs[j], dirs[i]]);
  }
  const creg = o.capReg || reg, ang = o.capAngle || 0;
  const cap = (c, nrm, on) => {
    if (!on) return;
    for (let i = 0; i < sides; i++) {
      const j = (i + 1) % sides;
      const uvp = (k) => {
        const t = (k / sides) * Math.PI * 2 + (o.rot || 0) + ang;
        return uvf(creg, 0.5 + 0.5 * Math.cos(t), 0.5 + 0.5 * Math.sin(t));
      };
      g.tri([c, add(c, mul(dirs[i], r)), add(c, mul(dirs[j], r))], [uvf(creg, 0.5, 0.5), uvp(i), uvp(j)], [nrm, nrm, nrm]);
    }
  };
  cap(a, mul(dn, -1), o.capStart);
  cap(b, dn, o.capEnd);
}

// rounded-rectangle plan, 4 segments per corner, corner centres fixed so insets keep concentric
function plan(inset) {
  const r = CR - inset, pts = [];
  const corners = [[CA, CZ, 90, 0], [CA, -CZ, 0, -90], [-CA, -CZ, -90, -180], [-CA, CZ, 180, 90]];
  for (const [cx, cz, a0, a1] of corners) {
    for (let k = 0; k <= 4; k++) {
      const a = ((a0 + (a1 - a0) * k / 4) * Math.PI) / 180;
      pts.push({ x: cx + r * Math.cos(a), z: cz + r * Math.sin(a), nx: Math.cos(a), nz: Math.sin(a) });
    }
  }
  return pts;
}
function tube(g, pts, closed, y0, y1, reg) {
  const n = pts.length, segs = closed ? n : n - 1;
  const cum = [0];
  for (let i = 0; i < segs; i++) { const a = pts[i], b = pts[(i + 1) % n]; cum.push(cum[i] + Math.hypot(b.x - a.x, b.z - a.z)); }
  const tot = cum[segs];
  for (let i = 0; i < segs; i++) {
    const a = pts[i], b = pts[(i + 1) % n];
    const ua = cum[i] / tot, ub = cum[i + 1] / tot;
    g.quad([[a.x, y0, a.z], [b.x, y0, b.z], [b.x, y1, b.z], [a.x, y1, a.z]],
      [uvf(reg, ua, 1), uvf(reg, ub, 1), uvf(reg, ub, 0), uvf(reg, ua, 0)],
      [[a.nx, 0, a.nz], [b.nx, 0, b.nz], [b.nx, 0, b.nz], [a.nx, 0, a.nz]]);
  }
}
function capFan(g, pts, y, up, reg) {
  const n = pts.length, N = [0, up ? 1 : -1, 0];
  const m = (x, z) => uvf(reg, (x + HX) / W, (z + HZ) / D);
  for (let i = 0; i < n; i++) {
    const a = pts[i], b = pts[(i + 1) % n];
    g.tri([[0, y, 0], [a.x, y, a.z], [b.x, y, b.z]], [m(0, 0), m(a.x, a.z), m(b.x, b.z)], [N, N, N]);
  }
}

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
    x.strokeStyle = "rgba(40,40,40,0.35)"; x.lineWidth = 2; x.strokeRect(14, 14, w - 28, h - 28);
  });
  region("front", (w, h) => {
    steel(w, h, "#8f9295", "#74777b");
    const px0 = 0.725 * w;
    x.fillStyle = "#26272a"; x.fillRect(px0, 0, w - px0, h);
    x.fillStyle = "rgba(255,255,255,0.12)"; x.fillRect(px0, 0, 2, h);
    // knob scales
    const cx = 0.8625 * w, ys = [0.2257, 0.469, 0.712].map((v) => v * h);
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
    x.fillStyle = "rgba(0,0,0,0.25)"; x.fillRect(0, 0.093 * h - 1, 0.725 * w, 2);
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
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.generateMipmaps = false;
  t.minFilter = THREE.LinearFilter;
  t.magFilter = THREE.LinearFilter;
  return t;
}

// ---------- the model ----------
export default function make() {
  const tex = paint();
  const matO = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.58, metalness: 0.2 });
  const matG = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.15, metalness: 0, transparent: true, depthWrite: false, side: THREE.DoubleSide });
  const root = new THREE.Group();
  const g = new Geo();

  const Y0 = 0.012, YP = 0.03, YT = 0.256, YR = 0.26;
  const OX0 = -0.185, OX1 = 0.09, OY0 = 0.04, OY1 = 0.235; // door opening in the front face
  const BACK = -0.14; // back of the cooking chamber

  // body: shell without a front wall (the front plate closes it), ledge cap, base cap
  const full = plan(0), plinth = plan(0.008), rim = plan(0.012);
  const open = full; // path; the front edge is the missing segment
  tube(g, open, false, YP, YT, "side");
  capFan(g, full, YT, true, "top");
  capFan(g, full, YP, false, "frame");
  // plinth (stepped base) and lid rim (stepped top)
  tube(g, plinth, true, Y0, YP, "frame");
  capFan(g, plinth, Y0, false, "frame");
  tube(g, rim, true, YT, YR, "frame");
  capFan(g, rim, YR, true, "top");

  // front plate: door bezel strips and the control panel share one face
  const fr = (x0, x1, y0, y1) => {
    const m = (x, y) => uvf("front", (x + CA) / (2 * CA), (YT - y) / (YT - YP));
    g.quad([[x0, y0, HZ], [x1, y0, HZ], [x1, y1, HZ], [x0, y1, HZ]], [m(x0, y0), m(x1, y0), m(x1, y1), m(x0, y1)], [0, 0, 1]);
  };
  fr(-CA, OX0, YP, YT); fr(OX1, CA, YP, YT); fr(OX0, OX1, OY1, YT); fr(OX0, OX1, YP, OY0);

  // cooking chamber, faces turned inward
  const ch = (P, n) => g.quad(P, [[0, 1], [1, 1], [1, 0], [0, 0]].map(([a, b]) => uvf("inner", a, b)), n);
  ch([[OX0, OY0, BACK], [OX1, OY0, BACK], [OX1, OY1, BACK], [OX0, OY1, BACK]], [0, 0, 1]);
  ch([[OX0, OY0, BACK], [OX0, OY0, HZ], [OX0, OY1, HZ], [OX0, OY1, BACK]], [1, 0, 0]);
  ch([[OX1, OY0, HZ], [OX1, OY0, BACK], [OX1, OY1, BACK], [OX1, OY1, HZ]], [-1, 0, 0]);
  ch([[OX0, OY1, HZ], [OX1, OY1, HZ], [OX1, OY1, BACK], [OX0, OY1, BACK]], [0, -1, 0]);
  ch([[OX0, OY0, BACK], [OX1, OY0, BACK], [OX1, OY0, HZ], [OX0, OY0, HZ]], [0, 1, 0]);
  // rack rails and heating elements
  box(g, OX0, -0.172, 0.065, 0.075, BACK, HZ - 0.004, "frame");
  box(g, 0.077, OX1, 0.065, 0.075, BACK, HZ - 0.004, "frame");
  for (const [y, z] of [[0.228, 0.07], [0.228, -0.06], [0.053, 0.07], [0.053, -0.06]])
    cyl(g, [OX0 + 0.002, y, z], [OX1 - 0.002, y, z], 0.004, 6, "elem");

  // wire rack, slid half out
  const RY = 0.0775, RX0 = -0.178, RX1 = 0.083, RZ0 = 0.03, RZ1 = 0.29;
  for (let i = 0; i < 8; i++) { const xx = RX0 + (RX1 - RX0) * i / 7; cyl(g, [xx, RY, RZ0], [xx, RY, RZ1], 0.0026, 4, "steel", { rot: Math.PI / 4 }); }
  for (let k = 0; k < 7; k++) { const zz = RZ0 + (RZ1 - RZ0) * k / 6; cyl(g, [RX0, RY + 0.0035, zz], [RX1, RY + 0.0035, zz], 0.0026, 4, "steel", { rot: Math.PI / 4 }); }

  // feet
  for (const sx of [-1, 1]) for (const sz of [-1, 1])
    cyl(g, [sx * 0.175, 0, sz * 0.115], [sx * 0.175, Y0, sz * 0.115], 0.018, 8, "black", { capStart: true });

  // control knobs (the lowest one snapped to a stub)
  const KX = 0.145;
  const knob = (y, tall, rBody, ang) => {
    cyl(g, [KX, y, HZ], [KX, y, HZ + 0.004], 0.021, 12, "black", { capEnd: true });
    cyl(g, [KX, y, HZ + 0.004], [KX, y, HZ + 0.004 + tall], rBody, 12, "knob", { capEnd: true, capReg: "knob", capAngle: ang });
  };
  knob(0.205, 0.02, 0.016, 0.9); knob(0.15, 0.02, 0.016, -1.3); knob(0.095, 0.006, 0.008, 0);

  // cut power cord with a strain-relief boot at the back
  cyl(g, [-0.14, 0.075, -HZ], [-0.14, 0.075, -HZ - 0.022], 0.009, 8, "black", { capEnd: true });
  cyl(g, [-0.14, 0.075, -HZ - 0.02], [-0.14, 0.075, -HZ - 0.075], 0.0045, 6, "black");
  cyl(g, [-0.14, 0.075, -HZ - 0.075], [-0.128, 0.04, -HZ - 0.12], 0.0045, 6, "black", { capEnd: true });

  root.add(g.mesh(matO));

  // door: hinged on the bottom edge, hanging open 30 degrees
  const dg = new Geo(), gl = new Geo();
  const DX = 0.1375, GX = 0.1125;
  box(dg, -DX, DX, 0, 0.03, -0.016, 0, "frame");
  box(dg, -DX, DX, 0.17, 0.195, -0.016, 0, "frame");
  box(dg, -DX, -GX, 0.03, 0.17, -0.016, 0, "frame");
  box(dg, GX, DX, 0.03, 0.17, -0.016, 0, "frame");
  box(dg, -0.111, -0.099, 0.176, 0.188, 0, 0.03, "black");
  box(dg, 0.099, 0.111, 0.176, 0.188, 0, 0.03, "black");
  cyl(dg, [-0.12, 0.182, 0.03], [0.12, 0.182, 0.03], 0.0075, 8, "black", { capStart: true, capEnd: true });
  const gp = [[-GX, 0.03], [0.06, 0.03], [GX, 0.08], [GX, 0.17], [-GX, 0.17]]; // lower right corner chipped off
  const gu = ([px, py]) => uvf("glass", (px + GX) / (2 * GX), (0.17 - py) / 0.14);
  for (let i = 1; i < 4; i++)
    gl.tri([[gp[0][0], gp[0][1], -0.006], [gp[i][0], gp[i][1], -0.006], [gp[i + 1][0], gp[i + 1][1], -0.006]], [gu(gp[0]), gu(gp[i]), gu(gp[i + 1])], [[0, 0, 1], [0, 0, 1], [0, 0, 1]]);
  const door = new THREE.Group();
  door.add(dg.mesh(matO), gl.mesh(matG));
  door.position.set((OX0 + OX1) / 2, OY0, HZ);
  door.rotation.x = (30 * Math.PI) / 180;
  root.add(door);

  return root;
}
