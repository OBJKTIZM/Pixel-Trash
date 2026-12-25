import * as THREE from "three";
import { toCreasedNormals } from "three/addons/utils/BufferGeometryUtils.js";

// A petrol string trimmer left in an overgrown yard.
// Built in "tool space" (X from engine to head, Y up as held, Z to the side),
// then rolled, tilted and turned until it rests on its engine and its guard.

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const rad = THREE.MathUtils.degToRad;
const ATLAS = 1024;

// ---------- texture areas, in canvas pixels [x, y, w, h] ----------
const R = {
  cover:    [8, 8, 300, 610],
  coverEnd: [322, 8, 190, 190],
  tank:     [322, 214, 190, 400],
  pull:     [526, 8, 200, 200],
  tankEnd:  [526, 222, 110, 110],
  cap:      [650, 222, 80, 80],
  edge:     [526, 346, 90, 90],
  guard:    [744, 8, 270, 420],
  dark:     [8, 636, 350, 190],
  gear:     [376, 636, 190, 190],
  spool:    [584, 636, 190, 190],
  spoolSide:[792, 636, 220, 70],
  line:     [792, 724, 100, 100],
  cable:    [910, 724, 100, 100],
  steel:    [8, 844, 1008, 90],
  plain:    [260, 636, 96, 188],  // the unribbed end of "dark"
};
const uvAt = (r, a, b) => new THREE.Vector2(
  (r[0] + 1 + THREE.MathUtils.clamp(a, 0, 1) * (r[2] - 2)) / ATLAS,
  1 - (r[1] + 1 + THREE.MathUtils.clamp(b, 0, 1) * (r[3] - 2)) / ATLAS);

// ---------- texture ----------
function paint(capUV) {
  const cv = document.createElement("canvas");
  cv.width = cv.height = ATLAS;
  const g = cv.getContext("2d");
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const rgba = (hex, a) => {
    const n = parseInt(hex.slice(1), 16);
    return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`;
  };
  const clip = (r, fn) => {
    g.save(); g.beginPath(); g.rect(r[0] - 5, r[1] - 5, r[2] + 10, r[3] + 10); g.clip(); fn(); g.restore();
  };
  const soft = (x, y, rx, col, a) => {
    const gr = g.createRadialGradient(x, y, 0, x, y, rx);
    gr.addColorStop(0, rgba(col, a)); gr.addColorStop(1, rgba(col, 0));
    g.fillStyle = gr; g.fillRect(x - rx, y - rx, rx * 2, rx * 2);
  };
  // base colour, a slow unevenness and a fine low grain
  const base = (r, col, uneven = 1) => clip(r, () => {
    g.fillStyle = col; g.fillRect(r[0] - 5, r[1] - 5, r[2] + 10, r[3] + 10);
    const n = Math.round((r[2] * r[3]) / 2600) + 4;
    for (let i = 0; i < n; i++)
      soft(r[0] + rnd() * r[2], r[1] + rnd() * r[3], 18 + rnd() * 50,
        rnd() < 0.5 ? "#ffffff" : "#000000", (0.025 + rnd() * 0.035) * uneven);
    const m = Math.round((r[2] * r[3]) / 9);
    for (let i = 0; i < m; i++) {
      g.fillStyle = rnd() < 0.5 ? "rgba(255,250,235,0.055)" : "rgba(20,14,6,0.075)";
      const s = 1 + rnd() * 1.8;
      g.fillRect(r[0] - 3 + rnd() * (r[2] + 6), r[1] - 3 + rnd() * (r[3] + 6), s, s);
    }
  });
  // one even dry film: a smooth fade from (x0,y0) to (x1,y1) with a fine crumbly grain
  const film = (r, x0, y0, x1, y1, max = 0.8, grains = 1) => clip(r, () => {
    const gr = g.createLinearGradient(x0, y0, x1, y1);
    gr.addColorStop(0, rgba("#6c604c", 0)); gr.addColorStop(0.45, rgba("#6c604c", max * 0.45));
    gr.addColorStop(1, rgba("#6c604c", max));
    g.fillStyle = gr; g.fillRect(r[0] - 5, r[1] - 5, r[2] + 10, r[3] + 10);
    const dx = x1 - x0, dy = y1 - y0, L2 = dx * dx + dy * dy;
    const n = Math.round((r[2] * r[3] * grains) / 14);
    for (let i = 0; i < n; i++) {
      const x = r[0] + rnd() * r[2], y = r[1] + rnd() * r[3];
      const t = THREE.MathUtils.clamp(((x - x0) * dx + (y - y0) * dy) / L2, 0, 1);
      if (rnd() > t * t * 0.9 + t * 0.1) continue;
      const straw = rnd() < 0.12;
      g.fillStyle = rgba(straw ? "#8a7e60" : rnd() < 0.5 ? "#7a6e58" : "#53483a", 0.25 + rnd() * 0.35);
      if (straw) {
        g.save(); g.translate(x, y); g.rotate(rnd() * 3.14); g.fillRect(-3, -0.8, 5 + rnd() * 4, 1.6); g.restore();
      } else g.fillRect(x, y, 1 + rnd() * 2, 1 + rnd() * 2);
    }
  });
  // a pressed groove: dark line with a light lip under it
  const groove = (x0, y0, x1, y1, w = 3) => {
    g.lineCap = "round"; g.lineWidth = w;
    g.strokeStyle = "rgba(25,18,8,0.5)"; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke();
    g.lineWidth = w * 0.6;
    g.strokeStyle = "rgba(255,240,210,0.22)"; g.beginPath(); g.moveTo(x0, y0 + w * 0.8); g.lineTo(x1, y1 + w * 0.8); g.stroke();
  };

  g.fillStyle = "#4a463e"; g.fillRect(0, 0, ATLAS, ATLAS);
  base(R.cover, "#6f6147", 0.25);
  base(R.coverEnd, "#6f6147", 0.25);
  base(R.pull, "#6f6147", 0.25);
  base(R.tank, "#6f6147", 0.25);
  base(R.tankEnd, "#6f6147", 0.25);
  base(R.cap, "#34332f", 0.3);
  base(R.edge, "#4b4a45", 0.3);
  base(R.guard, "#393836", 0.25);
  base(R.dark, "#32312f", 0.4);
  base(R.gear, "#5d5b56", 0.4);
  base(R.spool, "#3d3d3a", 0.3);
  base(R.spoolSide, "#373734", 0.3);
  base(R.line, "#5c5d58", 0.3);
  base(R.cable, "#2e2d2b", 0.3);
  base(R.steel, "#696660", 0.7);

  // engine cover: parting seam and two sets of cooling slots
  {
    const [x, y, w, h] = R.cover;
    groove(x + w * 0.84, y, x + w * 0.84, y + h, 4);
    for (let i = 0; i < 4; i++) {
      groove(x + 46 + i * 34, y + h * 0.33, x + 46 + i * 34, y + h * 0.46, 9);
    }
    for (let i = 0; i < 3; i++) groove(x + 60, y + h * (0.13 + i * 0.045), x + 210, y + h * (0.13 + i * 0.045), 8);
  }
  // tank: seam, filler boss, rating print, grime round the cap
  {
    const [x, y, w, h] = R.tank;
    clip(R.tank, () => {
      groove(x, y + h * 0.1, x + w, y + h * 0.1, 3);
      g.save();
      g.translate(x + w * 0.55, y + h * 0.31);
      g.fillStyle = "rgba(48,43,32,0.82)";
      g.textAlign = "center"; g.textBaseline = "middle";
      g.font = "bold 32px Arial, sans-serif"; g.fillText("MIX 40:1", 0, 0);
      g.font = "bold 20px Arial, sans-serif"; g.fillText("PETROL + OIL", 0, 31);
      g.restore();
      const cx = x + capUV[0] * w, cy = y + capUV[1] * h;
      soft(cx, cy + 8, 112, "#2b200f", 0.9);
      soft(cx, cy + 10, 72, "#1b1409", 0.9);
      for (let i = 0; i < 1400; i++) {
        const a = rnd() * 6.283, d = 22 + Math.pow(rnd(), 1.4) * 56;
        g.fillStyle = rgba(rnd() < 0.5 ? "#2a2116" : "#5a4a33", 0.4);
        g.fillRect(cx + Math.cos(a) * d, cy + Math.sin(a) * d, 1 + rnd() * 2, 1 + rnd() * 2);
      }
    });
  }
  // cap: knurled rim hint and a dirty top
  {
    const [x, y, w, h] = R.cap;
    clip(R.cap, () => {
      for (let i = 0; i < 9; i++) groove(x + 5 + i * 9, y + h * 0.66, x + 5 + i * 9, y + h, 3);
      soft(x + 40, y + 26, 30, "#6b5a3d", 0.25);
    });
  }
  // pull cover: louvre ring and the word
  {
    const [x, y, w, h] = R.pull;
    const cx = x + w / 2, cy = y + h / 2;
    clip(R.pull, () => {
      g.lineWidth = 4; g.strokeStyle = "rgba(30,22,8,0.45)";
      g.beginPath(); g.arc(cx, cy, 82, 0, 6.29); g.stroke();
      g.lineWidth = 2; g.strokeStyle = "rgba(255,236,190,0.22)";
      g.beginPath(); g.arc(cx, cy, 78, 0, 6.29); g.stroke();
      for (let i = -3; i <= 3; i++) {
        const l = 52 - Math.abs(i) * 7;
        groove(cx - l, cy + 8 + i * 13 + 14, cx + l, cy + 8 + i * 13 + 14, 6);
      }
      g.fillStyle = "rgba(34,28,16,0.85)";
      g.textAlign = "center"; g.textBaseline = "middle";
      g.font = "bold 33px Arial, sans-serif"; g.fillText("PULL", cx, cy - 46);
    });
  }
  // guard: moulded ribs, a hairline crack, the grass film low and outward
  {
    const [x, y, w, h] = R.guard;
    const px = (u) => x + ((u + 0.17) / 0.22) * w, py = (q) => y + ((0.165 - q) / 0.33) * h;
    const pol = (r, t) => [px(-Math.cos(rad(t)) * r * 1.07), py(Math.sin(rad(t)) * r * 1.07)];
    clip(R.guard, () => {
      for (const t of [-58, -12, 30]) groove(...pol(0.05, t), ...pol(0.118, t), 5);
      film(R.guard, x, py(0.06), x, py(-0.14), 0.92, 1.3);
      // crack from the rim inward, thinning to nothing
      let p = pol(0.146, -20);
      const way = [pol(0.122, -18), pol(0.104, -23), pol(0.084, -19), pol(0.066, -21)];
      way.forEach((q, i) => {
        g.lineCap = "round";
        g.lineWidth = 5 - i * 1.25; g.strokeStyle = "rgba(10,9,8,0.9)";
        g.beginPath(); g.moveTo(...p); g.lineTo(...q); g.stroke();
        g.lineWidth = 2 - i * 0.45; g.strokeStyle = "rgba(160,156,140,0.45)";
        g.beginPath(); g.moveTo(p[0], p[1] + 3); g.lineTo(q[0], q[1] + 3); g.stroke();
        p = q;
      });
    });
  }
  // gear head and spool carry the same film, on the side nearest the ground
  {
    const [x, y, w, h] = R.gear;
    groove(x, y + h * 0.5, x + w, y + h * 0.5, 4);
    film(R.gear, x + w * 0.3, y, x + w * 0.75, y, 0.65, 0.7);
    const s = R.spool, cx = s[0] + s[2] / 2, cy = s[1] + s[3] / 2;
    clip(s, () => {
      g.lineWidth = 6; g.strokeStyle = "rgba(10,10,8,0.55)";
      g.beginPath(); g.arc(cx, cy, 66, 0, 6.29); g.stroke();
      g.lineWidth = 3; g.strokeStyle = "rgba(210,205,185,0.3)";
      g.beginPath(); g.arc(cx, cy, 71, 0, 6.29); g.stroke();
      film(s, cx - 20, cy, s[0] + s[2], cy, 0.65, 0.7);
    });
    const t = R.spoolSide;
    groove(t[0], t[1] + 22, t[0] + t[2], t[1] + 22, 5);
    film(t, t[0] + t[2] * 0.3, t[1], t[0] + t[2] * 0.75, t[1], 0.6, 0.7);
  }
  // grip ribs on the dark parts
  {
    const [x, y, w, h] = R.dark;
    clip(R.dark, () => { for (let i = 0; i < 9; i++) groove(x + 108 + i * 17, y, x + 108 + i * 17, y + h, 4); });
  }
  return cv;
}

// ---------- geometry helpers ----------
class Part {
  constructor(name, crease = 50) { this.name = name; this.p = []; this.t = []; this.crease = crease; }
  // wound so that the face looks along `out`
  tri(a, b, c, ua, ub, uc, out) {
    const n = V(0, 0, 0).subVectors(b, a).cross(V(0, 0, 0).subVectors(c, a));
    if (n.lengthSq() < 1e-14) return;
    if (n.dot(out) < 0) { [b, c] = [c, b]; [ub, uc] = [uc, ub]; }
    for (const [v, u] of [[a, ua], [b, ub], [c, uc]]) { this.p.push(v.x, v.y, v.z); this.t.push(u.x, u.y); }
  }
  quad(a, b, c, d, ua, ub, uc, ud, out) {
    this.tri(a, b, c, ua, ub, uc, out);
    this.tri(a, c, d, ua, uc, ud, out);
  }
  // rings of equal point count joined into a skin; uv(i, j) gives the texture point
  loft(rings, uv) {
    const mid = rings.map((r) => r.reduce((s, v) => s.add(v), V(0, 0, 0)).divideScalar(r.length));
    const n = rings[0].length;
    for (let i = 0; i < rings.length - 1; i++)
      for (let j = 0; j < n; j++) {
        const k = (j + 1) % n;
        const a = rings[i][j], b = rings[i + 1][j], c = rings[i + 1][k], d = rings[i][k];
        const out = a.clone().add(b).add(c).add(d).multiplyScalar(0.25)
          .sub(mid[i].clone().add(mid[i + 1]).multiplyScalar(0.5));
        this.quad(a, b, c, d, uv(i, j), uv(i + 1, j), uv(i + 1, j + 1), uv(i, j + 1), out);
      }
  }
  cap(ring, out, rect) {
    const c = ring.reduce((s, v) => s.add(v), V(0, 0, 0)).divideScalar(ring.length);
    const up = Math.abs(out.y) > 0.9 ? V(0, 0, 1) : V(0, 1, 0);
    const rt = up.clone().cross(out).normalize();
    const tp = out.clone().cross(rt).normalize();
    let m = 0;
    for (const v of ring) m = Math.max(m, v.distanceTo(c));
    const uv = (v) => {
      const d = v.clone().sub(c);
      return uvAt(rect, 0.5 + d.dot(rt) / (2 * m), 0.5 - d.dot(tp) / (2 * m));
    };
    for (let j = 1; j < ring.length - 1; j++)
      this.tri(ring[0], ring[j], ring[j + 1], uv(ring[0]), uv(ring[j]), uv(ring[j + 1]), out);
  }
  mesh(mat, matrix) {
    let geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(this.p, 3));
    geo.setAttribute("uv", new THREE.Float32BufferAttribute(this.t, 2));
    if (matrix) geo.applyMatrix4(matrix);
    geo = toCreasedNormals(geo, rad(this.crease));
    const m = new THREE.Mesh(geo, mat);
    m.name = this.name;
    return m;
  }
}

// circle of n points round `axis` at `c`
function ring(c, axis, r, n, ref = V(0, 1, 0), r2 = r) {
  const a = axis.clone().normalize();
  const u = ref.clone().addScaledVector(a, -ref.dot(a)).normalize();
  const w = a.clone().cross(u);
  return Array.from({ length: n }, (_, j) => {
    const t = (j / n) * Math.PI * 2;
    return c.clone().addScaledVector(u, Math.cos(t) * r).addScaledVector(w, Math.sin(t) * r2);
  });
}

// a thin tube along a path, frames carried along so nothing twists
function tube(part, pts, radius, sides, rect, { startCap = false, endCap = false, ref } = {}) {
  const tans = pts.map((p, i) => pts[Math.min(i + 1, pts.length - 1)].clone()
    .sub(pts[Math.max(i - 1, 0)]).normalize());
  let n = ref ? ref.clone() : Math.abs(tans[0].y) < 0.8 ? V(0, 1, 0) : V(1, 0, 0);
  const len = [0];
  for (let i = 1; i < pts.length; i++) len.push(len[i - 1] + pts[i].distanceTo(pts[i - 1]));
  const rings = pts.map((p, i) => {
    n = n.clone().addScaledVector(tans[i], -n.dot(tans[i])).normalize();
    return ring(p, tans[i], Array.isArray(radius) ? radius[i] : radius, sides, n);
  });
  const L = len[len.length - 1];
  part.loft(rings, (i, j) => uvAt(rect, len[i] / L, j / sides));
  if (startCap) part.cap(rings[0], tans[0].clone().negate(), rect);
  if (endCap) part.cap(rings[rings.length - 1], tans[tans.length - 1], rect);
}

export default function make() {
  const parts = [];
  const P = (name, crease) => { const p = new Part(name, crease); parts.push(p); return p; };

  // ----- engine: ochre cover over a pale tank -----
  const coverSec = [ // [y, z]
    [-0.050, -0.091], [0.016, -0.108], [0.072, -0.093], [0.103, -0.052], [0.112, 0],
    [0.103, 0.052], [0.072, 0.093], [0.016, 0.108], [-0.050, 0.091]];
  const station = (sec, x, s, yc) => sec.map(([y, z]) => V(x, yc + (y - yc) * s, z * s));
  const cover = P("engine cover", 50);
  const coverRings = [[-0.806, 0.7], [-0.778, 0.97], [-0.668, 1.0], [-0.632, 0.74]]
    .map(([x, s]) => station(coverSec, x, s, 0.02));
  const perim = [0];
  for (let j = 0; j < coverSec.length; j++) {
    const a = coverSec[j], b = coverSec[(j + 1) % coverSec.length];
    perim.push(perim[j] + Math.hypot(a[0] - b[0], a[1] - b[1]));
  }
  const coverX = [0, 0.16, 0.8, 1];
  cover.loft(coverRings, (i, j) => uvAt(R.cover, coverX[i], perim[j] / perim[coverSec.length]));
  cover.cap(coverRings[0], V(-1, 0, 0), R.coverEnd);
  cover.cap(coverRings[3], V(1, 0, 0), R.coverEnd);

  const tankSec = [
    [-0.040, 0.086], [-0.074, 0.094], [-0.104, 0.060], [-0.112, 0],
    [-0.104, -0.060], [-0.074, -0.094], [-0.040, -0.086]];
  const tank = P("fuel tank", 50);
  const tx = [-0.800, -0.774, -0.648];
  const tankRings = [[tx[0], 0.76], [tx[1], 1], [tx[2], 0.93]]
    .map(([x, s]) => station(tankSec, x, s, -0.06));
  const tperim = [0];
  for (let j = 0; j < tankSec.length; j++) {
    const a = tankSec[j], b = tankSec[(j + 1) % tankSec.length];
    tperim.push(tperim[j] + Math.hypot(a[0] - b[0], a[1] - b[1]));
  }
  const tv = tankRings.map((r) => (r[0].x - tx[0]) / (tx[2] - tx[0]));
  tank.loft(tankRings, (i, j) => uvAt(R.tank, tv[i], tperim[j] / tperim[tankSec.length]));
  tank.cap(tankRings[0], V(-1, 0, 0), R.tankEnd);
  tank.cap(tankRings[2], V(1, 0, 0), R.tankEnd);

  // fuel cap on the tank's upper shoulder
  const capAxis = V(0, -0.66, 0.75).normalize();
  const capAt = V(-0.738, -0.090, 0.077);
  const capUV = [(capAt.x - tx[0]) / (tx[2] - tx[0]), (tperim[1] + (tperim[2] - tperim[1]) * 0.52) / tperim[tankSec.length]];
  const cap = P("fuel cap", 40);
  const capRings = [-0.006, 0.020].map((d, i) =>
    ring(capAt.clone().addScaledVector(capAxis, d), capAxis, i ? 0.025 : 0.028, 10, V(1, 0, 0)));
  cap.loft(capRings, (i, j) => uvAt(R.cap, j / 10, i ? 0.55 : 1));
  cap.cap(capRings[1], capAxis, R.cap);

  // pull cover on the side that lies uppermost, and its handle
  const pc = V(-0.724, 0.022, 0);
  const pull = P("pull cover", 40);
  const pr = [[0.080, 0.066], [0.126, 0.048]]
    .map(([z, r]) => ring(V(pc.x, pc.y, z), V(0, 0, 1), r, 11));
  pull.loft(pr, (i, j) => uvAt(R.coverEnd, i, j / 11));
  pull.cap(pr[1], V(0, 0, 1), [R.pull[0] + 28, R.pull[1] + 28, 144, 144]);
  const ph = P("pull handle", 40);
  tube(ph, [V(-0.758, 0.068, 0.131), V(-0.690, 0.068, 0.131)],
    0.012, 4, R.plain, { startCap: true, endCap: true });

  // clutch drum housing
  const clutch = P("clutch housing", 40);
  const cr = [[-0.636, 0.062], [-0.556, 0.017]]
    .map(([x, r]) => ring(V(x, 0, 0), V(1, 0, 0), r, 8));
  clutch.loft(cr, (i, j) => uvAt(R.plain, i, j / 8));

  // ----- shaft, straight then bent -----
  const beta = rad(28), bendR = 0.44, x0 = 0.485;
  const arc = (a) => V(x0 + bendR * Math.sin(a), bendR * (1 - Math.cos(a)), 0);
  const uDir = V(Math.cos(beta), Math.sin(beta), 0);       // along the bent end
  const sDir = V(Math.sin(beta), -Math.cos(beta), 0);      // spool axis
  const G = arc(beta).addScaledVector(uDir, 0.05);
  const shaft = P("shaft", 80);
  tube(shaft, [V(-0.558, 0, 0), V(x0, 0, 0), arc(beta / 3), arc((beta * 2) / 3), arc(beta), G.clone()],
    0.0145, 5, R.steel, { ref: V(0, 1, 0) });

  // ----- trigger grip -----
  const grip = P("grip", 50);
  const gr = [[-0.432, 0.020, 0.019, 0], [-0.405, 0.031, 0.026, -0.002], [-0.292, 0.042, 0.027, -0.014], [-0.232, 0.021, 0.019, -0.002]]
    .map(([x, ry, rz, yc]) => ring(V(x, yc, 0), V(1, 0, 0), ry, 8, V(0, 1, 0), rz));
  const gv = [0, 0.3, 0.75, 1];
  grip.loft(gr, (i, j) => uvAt(R.dark, gv[i], j / 8));
  grip.cap(gr[0], V(-1, 0, 0), R.dark);
  grip.cap(gr[3], V(1, 0, 0), R.dark);
  const trig = P("trigger", 40);
  {
    const prof = [[-0.372, -0.026], [-0.322, -0.040], [-0.338, -0.076], [-0.362, -0.074]];
    const sides = [-0.007, 0.007].map((z) => prof.map(([x, y]) => V(x, y, z)));
    trig.loft(sides, (i, j) => uvAt(R.edge, i, j / 4));
    trig.cap(sides[0], V(0, 0, -1), R.edge);
    trig.cap(sides[1], V(0, 0, 1), R.edge);
  }

  // ----- loop handle, snapped away from its clamp on one side -----
  const hx = -0.01;
  const clamp = P("handle clamp", 40);
  const cl = [hx - 0.028, hx + 0.028].map((x) => ring(V(x, 0, 0), V(1, 0, 0), 0.027, 6));
  clamp.loft(cl, (i, j) => uvAt(R.plain, i, j / 6));
  clamp.cap(cl[0], V(-1, 0, 0), R.plain);
  clamp.cap(cl[1], V(1, 0, 0), R.plain);
  const loop = P("loop handle", 75);
  {
    // v: away from the shaft, a: across the loop, lean: towards the engine
    const v = V(0, -0.02, 1).normalize();
    const a = V(0.50, 1, 0.02).normalize();
    const at = (s, h) => V(hx, 0, 0).addScaledVector(a, s).addScaledVector(v, h).add(V(-h * 0.18, 0, 0));
    const bend = (p0, p1, p2) => new THREE.QuadraticBezierCurve(
      new THREE.Vector2(...p0), new THREE.Vector2(...p1), new THREE.Vector2(...p2)).getPoints(4);
    const path = [new THREE.Vector2(-0.014, 0.016),
      ...bend([-0.070, 0.072], [-0.108, 0.176], [-0.028, 0.178]),
      ...bend([0.028, 0.178], [0.108, 0.176], [0.070, 0.072]),
      new THREE.Vector2(0.030, 0.034)].map((q) => at(q.x, q.y));
    path[path.length - 1].x += 0.010; // sprung a little aside at the break
    tube(loop, path, 0.0135, 4, R.plain, { endCap: true, ref: V(1, 0, 0) });
    tube(loop, [at(0.012, 0.014), at(0.021, 0.024)], [0.0135, 0.012], 4, R.edge, { endCap: true, ref: V(1, 0, 0) });
  }

  // ----- gear head -----
  const gear = P("gear head", 45);
  const gh = [[-0.036, 0.033], [0.040, 0.037]]
    .map(([d, r]) => ring(G.clone().addScaledVector(sDir, d), sDir, r, 8, uDir));
  gear.loft(gh, (i, j) => uvAt(R.gear, j / 8, 1 - i));
  gear.cap(gh[0], sDir.clone().negate(), R.gear);

  // ----- guard: half-round fan, one side broken away -----
  const guard = P("guard", 40);
  const C = G.clone().addScaledVector(sDir, 0.022);
  const W = V(0, 0, 1);
  const gpt = (r, t, h) => C.clone()
    .addScaledVector(uDir, -Math.cos(rad(t)) * r).addScaledVector(W, Math.sin(rad(t)) * r)
    .addScaledVector(sDir, h);
  const guv = (v) => {
    const d = v.clone().sub(C);
    return uvAt(R.guard, (d.dot(uDir) + 0.17) / 0.22, (0.165 - d.dot(W)) / 0.33);
  };
  const T0 = -96, N = 7;
  // radius, depth, angle at which this ring is broken off
  const prof = [[0.030, 0.000, 92], [0.088, 0.004, 38], [0.140, 0.014, 62], [0.154, 0.040, 47]];
  const under = prof.map(([r, h, tm]) => Array.from({ length: N + 1 }, (_, k) => {
    const t = T0 + ((tm - T0) * k) / N;
    return gpt(r, t, h + 0.0045);
  }));
  const over = under.map((row, i) => row.map((v) => v.clone().addScaledVector(sDir, -0.009)));
  const face = (rows, list, dir) => {
    for (let m = 0; m < list.length - 1; m++) {
      const A = rows[list[m]], B = rows[list[m + 1]];
      for (let k = 0; k < N; k++)
        guard.quad(A[k], B[k], B[k + 1], A[k + 1], guv(A[k]), guv(B[k]), guv(B[k + 1]), guv(A[k + 1]), dir);
    }
  };
  face(under, [0, 1, 2, 3], sDir);
  face(over, [0, 1, 2, 3], sDir.clone().negate());
  const eu = (a, b) => uvAt(R.edge, a, b);
  for (let k = 0; k < N; k++) { // rim of the lip
    const a = under[3][k], b = under[3][k + 1], c = over[3][k + 1], d = over[3][k];
    const out = a.clone().add(b).multiplyScalar(0.5).sub(C);
    guard.quad(a, b, c, d, eu(0, 0), eu(1, 0), eu(1, 1), eu(0, 1), out.addScaledVector(sDir, -out.dot(sDir)));
  }
  for (const [k, sign] of [[0, -1], [N, 1]]) // the two radial edges, one of them the break
    for (let m = 0; m < 3; m++) {
      const a = under[m][k], b = under[m + 1][k], c = over[m + 1][k], d = over[m][k];
      const t = rad(k ? prof[m][2] : T0);
      const out = uDir.clone().multiplyScalar(Math.sin(t)).addScaledVector(W, Math.cos(t)).multiplyScalar(sign);
      guard.quad(a, b, c, d, eu(0, 0), eu(1, 0), eu(1, 1), eu(0, 1), out);
    }

  // ----- line spool and its bump knob -----
  const spool = P("spool", 40);
  const sp = [0.038, 0.076].map((d) => ring(G.clone().addScaledVector(sDir, d), sDir, 0.060, 12, uDir));
  spool.loft(sp, (i, j) => uvAt(R.spoolSide, j / 12, i));
  spool.cap(sp[0], sDir.clone().negate(), R.spool);
  spool.cap(sp[1], sDir, R.spool);
  const knob = P("bump knob", 40);
  const kn = [[0.074, 0.028], [0.096, 0.022]]
    .map(([d, r]) => ring(G.clone().addScaledVector(sDir, d), sDir, r, 8, uDir));
  knob.loft(kn, (i, j) => uvAt(R.plain, i, j / 8));
  knob.cap(kn[1], sDir, R.plain);

  // ---------- pose ----------
  const roll = new THREE.Matrix4().makeRotationX(rad(-94));
  const lowest = (names, m) => {
    let best = V(0, 1e9, 0);
    const v = V(0, 0, 0);
    for (const p of parts) {
      if (!names.includes(p.name)) continue;
      for (let i = 0; i < p.p.length; i += 3) {
        v.set(p.p[i], p.p[i + 1], p.p[i + 2]).applyMatrix4(m);
        if (v.y < best.y) best.copy(v);
      }
    }
    return best;
  };
  // tilt until the engine and the guard both touch
  let tilt = 0;
  const pose = new THREE.Matrix4();
  for (let i = 0; i < 6; i++) {
    pose.makeRotationZ(tilt).multiply(roll);
    const e = lowest(["engine cover", "fuel tank", "pull cover", "fuel cap"], pose);
    const h = lowest(["guard", "spool", "gear head"], pose);
    tilt += Math.atan2(e.y - h.y, h.x - e.x);
  }
  pose.makeRotationY(rad(-17)).multiply(new THREE.Matrix4().makeRotationZ(tilt)).multiply(roll);
  const floor = Math.min(...parts.map((p) => lowest([p.name], pose).y));
  pose.premultiply(new THREE.Matrix4().makeTranslation(0, -floor, 0));
  const W_ = (v) => v.clone().applyMatrix4(pose);
  const Wd = (v) => v.clone().transformDirection(pose);

  // ----- lines and throttle cable, laid in world space so they hang true -----
  const lineAt = (dir) => G.clone().addScaledVector(sDir, 0.057).addScaledVector(dir, 0.058);
  const flat = (v) => V(v.x, 0, v.z).normalize();
  const bez = (p0, p1, p2, p3, n) => new THREE.CubicBezierCurve3(p0, p1, p2, p3).getPoints(n)
    .map((p) => (p.y = Math.max(p.y, 0.0035), p));
  const lines = P("lines", 80);
  for (const [dir, run, side] of [
    [uDir.clone().addScaledVector(W, -0.7).normalize(), 0.11, 0.035],
    [W.clone().negate().addScaledVector(uDir, -0.45).normalize(), 0.09, 0.075]]) {
    const a = W_(lineAt(dir)), out = Wd(dir), f = flat(out);
    const across = V(-f.z, 0, f.x);
    if (across.z < 0) across.negate();
    const end = a.clone().addScaledVector(f, run + 0.02).addScaledVector(across, side);
    end.y = 0.004;
    const p1 = a.clone().addScaledVector(out, 0.055);
    p1.y = Math.min(p1.y, a.y);
    const p2 = a.clone().lerp(end, 0.4);
    p2.y = -0.02; // the curve is held at ground height, so it lies along it
    const pts = bez(a, p1, p2, end, 6);
    tube(lines, pts, 0.0042, 3, R.line, { endCap: true });
  }
  const cable = P("throttle cable", 80);
  {
    const a = W_(V(-0.424, -0.014, 0.008)), b = W_(V(-0.640, 0.036, 0.040));
    const m1 = a.clone().lerp(b, 0.2), m2 = a.clone().lerp(b, 0.75);
    m1.y -= 0.075; m2.y -= 0.02; m1.z += 0.075; m2.z += 0.065;
    tube(cable, bez(a, m1, m2, b, 7), 0.0055, 3, R.cable);
  }

  // ---------- meshes ----------
  const tex = new THREE.CanvasTexture(paint(capUV));
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.72, metalness: 0.12 });

  const tool = new THREE.Group();
  tool.name = "string trimmer";
  const inWorld = new Set(["lines", "throttle cable"]);
  for (const p of parts) tool.add(p.mesh(mat, inWorld.has(p.name) ? null : pose));
  const box = new THREE.Box3().setFromObject(tool);
  const mid = box.getCenter(V(0, 0, 0));
  for (const m of tool.children) m.geometry.translate(-mid.x, -box.min.y, -mid.z);
  return tool;
}
