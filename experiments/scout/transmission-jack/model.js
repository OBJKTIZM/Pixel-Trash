import * as THREE from "three";

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const S = 1024;
let seed = 7;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const rr = (a, b) => a + (b - a) * rnd();

// ---------- texture ----------
const R = {
  railL: [0, 0, 940, 204], railR: [0, 208, 940, 204], arm: [0, 416, 460, 264],
  paint: [470, 416, 200, 200], deck: [688, 416, 332, 330], cyl: [0, 684, 320, 164],
  steel: [324, 684, 130, 164], black: [460, 620, 222, 140], cradle: [688, 750, 332, 270],
  wheel: [0, 852, 144, 144], tread: [148, 852, 250, 60], dim: [148, 920, 60, 60], rust: [404, 852, 276, 168],
};

function paintTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = S;
  const g = c.getContext("2d");

  const dab = (x, y, r, col, a, sx = 1, sy = 1) => {
    g.save(); g.translate(x, y); g.scale(sx, sy);
    const gr = g.createRadialGradient(0, 0, 0, 0, 0, r);
    gr.addColorStop(0, `rgba(${col},${a})`); gr.addColorStop(0.55, `rgba(${col},${a * 0.7})`); gr.addColorStop(1, `rgba(${col},0)`);
    g.fillStyle = gr; g.fillRect(-r, -r, r * 2, r * 2); g.restore();
  };
  const clipped = (key, fn) => {
    const [x, y, w, h] = R[key];
    g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); fn(x, y, w, h); g.restore();
  };
  // base colour, slow soft unevenness, fine grain
  const base = (key, hex, uneven = 1) => clipped(key, (x, y, w, h) => {
    g.fillStyle = hex; g.fillRect(x, y, w, h);
    for (let i = 0; i < (w * h) / 900; i++)
      dab(x + rr(0, w), y + rr(0, h), rr(16, 55), rnd() < 0.5 ? "20,14,10" : "190,170,150", rr(0.025, 0.065) * uneven);
    const im = g.getImageData(x, y, w, h), d = im.data;
    const small = [];
    const sw = Math.ceil(w / 2) + 1;
    for (let i = 0; i < sw * (Math.ceil(h / 2) + 1); i++) small.push(rr(-1, 1));
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const k = (j * w + i) * 4, n = small[(j >> 1) * sw + (i >> 1)] * 5 + rr(-3, 3);
      d[k] += n; d[k + 1] += n; d[k + 2] += n;
    }
    g.putImageData(im, x, y);
  });

  const RED = "#6f3a33", BLACK = "#3b3a38", STEEL = "#6b6862";
  for (const k of ["railL", "railR", "arm", "paint", "deck"]) base(k, RED);
  base("black", BLACK, 0.8); base("cradle", BLACK, 0.8);
  base("cyl", STEEL, 0.25); base("steel", STEEL, 0.4);
  base("wheel", "#353432", 0.7); base("tread", "#383735", 0.8);
  base("rust", "#5f4a3c", 0.8);
  base("dim", "#24211e", 0.3);

  // paint rubbed off an edge: a thin ragged soft strip of dull steel
  const worn = (x0, y0, x1, y1, width = 3.6, amount = 1) => {
    const len = Math.hypot(x1 - x0, y1 - y0);
    const p1 = rr(0, 6), p2 = rr(0, 6);
    for (let s = 0; s < len; s += 1.3) {
      const t = s / len;
      const m = Math.sin(s * 0.023 + p1) + Math.sin(s * 0.061 + p2) * 0.7 + (1 - amount) * -1.5;
      const ends = Math.max(0, 1 - Math.min(s, len - s) / 70);
      const k = Math.min(1, Math.max(0, m * 0.6 + 0.25 + ends));
      if (k <= 0.02) continue;
      const x = x0 + (x1 - x0) * t + rr(-1, 1), y = y0 + (y1 - y0) * t + rr(-1.2, 1.2);
      dab(x, y, width * rr(1.1, 1.9) * (0.5 + k * 0.6), "78,56,46", 0.35 * k);
      dab(x, y, width * rr(0.7, 1.15) * (0.4 + k * 0.6), "138,133,124", rr(0.5, 0.85) * k);
    }
  };
  // oil: one smooth dark film, its strength given by a function over the region
  const film = (key, alpha) => {
    const [x, y, w, h] = R[key];
    const im = g.getImageData(x, y, w, h), d = im.data;
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const k = (j * w + i) * 4, a = alpha(i / w, j / h);
      if (a <= 0) continue;
      d[k] += (26 - d[k]) * a; d[k + 1] += (22 - d[k + 1]) * a; d[k + 2] += (18 - d[k + 2]) * a;
    }
    g.putImageData(im, x, y);
  };
  const soft = (e0, e1, x) => { const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0))); return t * t * (3 - 2 * t); };

  // rails: strip v = inner side 0-43, chamfer 43-53, top 53-94, chamfer 94-104, outer 104-147, bottom 147-202
  for (const [key, side] of [["railL", -1], ["railR", 1]]) clipped(key, (x, y, w) => {
    for (const v of [48, 99, 148]) worn(x + 40, y + v, x + 900, y + v, v === 148 ? 3 : 3.8, v === 48 ? 0.8 : 1);
    for (const u of [42, 898]) worn(x + u, y + 4, x + u, y + 146, 3.6, 1);
    worn(x + 40, y + 3, x + 900, y + 3, 2.2, 0.4);
    // bolt heads of the pivot pin and deck, pressed into the outer face
    for (const z of [-0.32, 0.2]) {
      const u = x + 40 + (z + 0.43) * 1000;
      dab(u, y + 128, 17, "30,20,16", 0.5);
      g.fillStyle = "#5c514a"; g.beginPath(); g.arc(u, y + 126, 10, 0, 7); g.fill();
      dab(u - 2, y + 123, 7, "150,135,120", 0.35);
    }
  });
  clipped("arm", (x, y, w) => {
    // arm strip v: side 0-41, chamfer 41-51, top 51-122, chamfer 122-132, side 132-173, under 173-258
    for (const v of [46, 127, 173, 2]) worn(x + 12, y + v, x + 448, y + v, 3, v > 100 && v < 150 ? 0.9 : 0.6);
  });
  clipped("deck", (x, y, w, h) => {
    for (const v of [5, h - 5]) worn(x + 4, y + v, x + w - 4, y + v, 3.4, 1);
  });
  clipped("paint", (x, y, w, h) => {
    worn(x + 3, y + 3, x + w - 3, y + 3, 2.6, 0.6); worn(x + 3, y + h - 3, x + w - 3, y + h - 3, 2.6, 0.6);
  });
  clipped("cradle", (x, y, w, h) => {
    // pressed rim and two adjusting slots
    g.strokeStyle = "rgba(20,19,17,0.5)"; g.lineWidth = 3; g.strokeRect(x + 16, y + 16, w - 32, h - 32);
    g.strokeStyle = "rgba(140,135,125,0.22)"; g.lineWidth = 2; g.strokeRect(x + 19, y + 19, w - 38, h - 38);
    for (const v of [h * 0.24, h * 0.8]) {
      g.lineCap = "round";
      g.strokeStyle = "rgba(150,144,132,0.3)"; g.lineWidth = 16; g.beginPath(); g.moveTo(x + 62, y + v + 2); g.lineTo(x + w - 62, y + v + 2); g.stroke();
      g.strokeStyle = "#201f1d"; g.lineWidth = 13; g.beginPath(); g.moveTo(x + 62, y + v); g.lineTo(x + w - 62, y + v); g.stroke();
    }
    dab(x + w / 2, y + h / 2, 30, "20,18,16", 0.35);
    g.fillStyle = "#43413e"; g.beginPath(); g.arc(x + w / 2, y + h / 2, 14, 0, 7); g.fill();
  });
  // round the lower (pump) end of the cylinder, v = 0
  film("cyl", (u, v) => {
    const reach = 0.56 + 0.07 * Math.sin(u * 6.283 + 1) + 0.035 * Math.sin(u * 18.85);
    return 0.78 * (1 - soft(reach - 0.36, reach + 0.1, v));
  });
  // one soft pool on the deck beneath it (deck v = back to front)
  film("deck", (u, v) => {
    const dx = (u - 0.5) * 332 / 128, dy = (v - 0.6) * 330 / 122, a = Math.atan2(dy, dx);
    const d = Math.hypot(dx, dy) / (1 + 0.11 * Math.sin(3 * a + 0.6) + 0.06 * Math.sin(5 * a + 2));
    return 0.76 * (1 - soft(0.45, 1.08, d));
  });
  film("steel", (u, v) => 0.6 * soft(0.55, 1, v));
  clipped("wheel", (x, y) => {
    const cx = x + 72, cy = y + 72;
    const ring = (r, col, lw) => { g.strokeStyle = col; g.lineWidth = lw; g.beginPath(); g.arc(cx, cy, r, 0, 7); g.stroke(); };
    g.fillStyle = "#6a665f"; g.beginPath(); g.arc(cx, cy, 36, 0, 7); g.fill();
    ring(38, "rgba(15,14,12,0.7)", 5); ring(31, "rgba(30,26,22,0.45)", 4); ring(28, "rgba(175,168,154,0.3)", 2);
    ring(62, "rgba(15,14,12,0.35)", 3); ring(66, "rgba(140,134,124,0.18)", 2);
    g.fillStyle = "#4a443d"; g.beginPath(); g.arc(cx, cy, 13, 0, 7); g.fill();
    dab(cx - 3, cy - 3, 9, "170,160,145", 0.45);
    dab(cx, cy + 8, 30, "24,19,15", 0.3);
    for (let i = 0; i < 60; i++) dab(cx + rr(-60, 60), cy + rr(30, 68), rr(6, 14), "130,122,108", 0.05);
  });
  clipped("tread", (x, y, w, h) => {
    for (let i = 0; i < 180; i++) dab(x + rr(0, w), y + h / 2 + rr(-10, 10), rr(4, 10), "135,128,115", 0.06);
    for (const v of [4, h - 4]) { g.fillStyle = "rgba(20,18,16,0.3)"; g.fillRect(x, y + v - 2, w, 4); }
  });
  clipped("rust", (x, y, w, h) => {
    for (let i = 0; i < 500; i++) dab(x + rr(0, w), y + rr(0, h), rr(3, 12), ["48,36,28", "112,92,74", "128,120,108", "80,60,46"][(rnd() * 4) | 0], rr(0.08, 0.2));
  });

  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

// ---------- geometry ----------
class Part {
  constructor() { this.p = []; this.n = []; this.u = []; }
  tri(a, b, c, na, nb, nc, ua, ub, uc) {
    const f = b.clone().sub(a).cross(c.clone().sub(a));
    if (f.lengthSq() < 1e-14) return;
    if (f.dot(na.clone().add(nb).add(nc)) < 0) { [b, c] = [c, b]; [nb, nc] = [nc, nb]; [ub, uc] = [uc, ub]; }
    for (const [p, n, u] of [[a, na, ua], [b, nb, ub], [c, nc, uc]]) {
      this.p.push(p.x, p.y, p.z); this.n.push(n.x, n.y, n.z); this.u.push(u[0] / S, 1 - u[1] / S);
    }
  }
  quad(a, b, c, d, n, ua, ub, uc, ud) {
    this.tri(a, b, c, n, n, n, ua, ub, uc); this.tri(a, c, d, n, n, n, ua, uc, ud);
  }
  mesh(mat, name) {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(this.u, 2));
    const m = new THREE.Mesh(g, mat); m.name = name; return m;
  }
}

// flat mapping into a region at about 1 px per mm
const planar = (key, scale = 1000) => (a, b) => {
  const [x, y, w, h] = R[key];
  return [x + Math.min(w - 2, Math.max(2, w / 2 + a * scale)), y + Math.min(h - 2, Math.max(2, h / 2 + b * scale))];
};

// extrude a 2D outline: point = o + A*a + B*b + C*c, c from c0 to c1
function extrude(part, pts, o, A, B, c0, c1, opt) {
  const C = A.clone().cross(B).normalize();
  const at = (p, c) => o.clone().addScaledVector(A, p[0]).addScaledVector(B, p[1]).addScaledVector(C, c);
  let area = 0;
  pts.forEach((p, i) => { const q = pts[(i + 1) % pts.length]; area += p[0] * q[1] - q[0] * p[1]; });
  const sgn = Math.sign(area);
  pts.forEach((p, i) => {
    const q = pts[(i + 1) % pts.length];
    if (opt.skip && opt.skip.includes(i)) return;
    const dx = q[0] - p[0], dy = q[1] - p[1];
    const n = A.clone().multiplyScalar(dy * sgn).addScaledVector(B, -dx * sgn).normalize();
    const uv = (k, c) => opt.side(i, k, c, p, q);
    part.quad(at(p, c0), at(q, c0), at(q, c1), at(p, c1), n, uv(0, c0), uv(1, c0), uv(1, c1), uv(0, c1));
  });
  const tris = THREE.ShapeUtils.triangulateShape(pts.map((p) => new THREE.Vector2(p[0], p[1])), []);
  for (const [c, dir, fn] of [[c0, -1, opt.cap0 || opt.cap], [c1, 1, opt.cap1 || opt.cap]]) {
    if (!fn) continue;
    const n = C.clone().multiplyScalar(dir);
    for (const t of tris) {
      const [i, j, k] = t;
      part.tri(at(pts[i], c), at(pts[j], c), at(pts[k], c), n, n, n, fn(pts[i]), fn(pts[j]), fn(pts[k]));
    }
  }
}

// revolve a profile [r, t] round the axis W from o; smooth round, hard between bands
function revolve(part, o, W, prof, sides, opt) {
  W = W.clone().normalize();
  const U = Math.abs(W.x) > 0.9 ? V(0, 0, 1) : V(1, 0, 0);
  U.addScaledVector(W, -U.dot(W)).normalize();
  const Vv = W.clone().cross(U);
  const dir = (k) => { const a = (k / sides) * Math.PI * 2 + (opt.phase || 0); return U.clone().multiplyScalar(Math.cos(a)).addScaledVector(Vv, Math.sin(a)); };
  const at = (r, t, k) => o.clone().addScaledVector(W, t).addScaledVector(dir(k), r);
  for (let b = 0; b < prof.length - 1; b++) {
    const [r0, t0] = prof[b], [r1, t1] = prof[b + 1];
    const l = Math.hypot(r1 - r0, t1 - t0), nr = (t1 - t0) / l, na = -(r1 - r0) / l;
    for (let k = 0; k < sides; k++) {
      const n0 = dir(k).multiplyScalar(nr).addScaledVector(W, na), n1 = dir(k + 1).multiplyScalar(nr).addScaledVector(W, na);
      const a = at(r0, t0, k), bb = at(r0, t0, k + 1), c = at(r1, t1, k + 1), d = at(r1, t1, k);
      const uv = (kk, j) => opt.side(kk / sides, j, b);
      part.tri(a, bb, c, n0, n1, n1, uv(k, 0), uv(k + 1, 0), uv(k + 1, 1));
      part.tri(a, c, d, n0, n1, n0, uv(k, 0), uv(k + 1, 1), uv(k, 1));
    }
  }
  const cap = (r, t, sign, fn) => {
    const n = W.clone().multiplyScalar(sign);
    const uv = (k) => { const a = (k / sides) * Math.PI * 2; return fn(Math.cos(a), Math.sin(a), r); };
    for (let k = 1; k < sides - 1; k++) part.tri(at(r, t, 0), at(r, t, k), at(r, t, k + 1), n, n, n, uv(0), uv(k), uv(k + 1));
  };
  if (opt.cap0) cap(prof[0][0], prof[0][1], -1, opt.cap0);
  if (opt.cap1) cap(prof[prof.length - 1][0], prof[prof.length - 1][1], 1, opt.cap1);
}

const inRegion = (key) => (u, j) => { const [x, y, w, h] = R[key]; return [x + 2 + u * (w - 4), y + 2 + j * (h - 4)]; };
const discIn = (key, rad) => (c, s) => { const [x, y, w, h] = R[key]; return [x + w / 2 + c * rad, y + h / 2 + s * rad]; };

// box by ranges; skip faces named in `no`
function box(part, x0, x1, y0, y1, z0, z1, key, no = "", top) {
  const q = (name, n, pts, f) => {
    if (no.includes(name)) return;
    const uv = pts.map(f);
    part.quad(...pts.map((p) => V(...p)), n, ...uv);
  };
  const side = planar(key), t = top || ((p) => planar(key)(p[0], p[2]));
  q("T", V(0, 1, 0), [[x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]], t);
  q("B", V(0, -1, 0), [[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]], (p) => side(p[0], p[2]));
  q("F", V(0, 0, 1), [[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], (p) => side(p[0], (y1 + y0) / 2 - p[1]));
  q("K", V(0, 0, -1), [[x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0]], (p) => side(p[0], (y1 + y0) / 2 - p[1]));
  q("R", V(1, 0, 0), [[x1, y0, z0], [x1, y0, z1], [x1, y1, z1], [x1, y1, z0]], (p) => side(p[2], (y1 + y0) / 2 - p[1]));
  q("L", V(-1, 0, 0), [[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]], (p) => side(p[2], (y1 + y0) / 2 - p[1]));
}

export default function make() {
  seed = 7;
  const map = paintTexture();
  const paint = new THREE.MeshStandardMaterial({ map, roughness: 0.78, metalness: 0.08 });
  const steel = new THREE.MeshStandardMaterial({ map, roughness: 0.66, metalness: 0.35 });
  const out = [];
  const add = (part, mat, name) => { const m = part.mesh(mat, name); out.push(m); return m; };

  // --- frame: two bevelled rails, deck under the cylinder, pivot shaft ---
  const frame = new Part();
  const RY = 0.102, RH = 0.058, RW = 0.064, c = 0.008, RX = 0.186;
  for (const [sx, key] of [[-1, "railL"], [1, "railR"]]) {
    // outline listed from the inner bottom corner: inner, chamfer, top, chamfer, outer, bottom
    const i = -sx * RW / 2, o = sx * RW / 2;
    const pts = [[i, 0], [i, RH - c], [i + sx * c, RH], [o - sx * c, RH], [o, RH - c], [o, 0]];
    const v = [0, 44, 53, 95, 104, 148, 203];
    const [x, y] = R[key];
    extrude(frame, pts, V(sx * RX, RY, 0), V(1, 0, 0), V(0, 1, 0), -0.43, 0.43, {
      side: (n, k, z) => [x + 40 + (z + 0.43) * 1000, y + v[n + k] + (n === 5 && k === 1 ? -1 : 0)],
      cap: (p) => planar("paint")(p[0], 0.029 - p[1]),
    });
  }
  const IN = RX - RW / 2;
  {
    const [x, y, w, h] = R.deck;
    box(frame, -IN, IN, 0.1, 0.118, 0.02, 0.36, "paint", "LR", (p) => [x + w / 2 + p[0] * 1000, y + 4 + ((p[2] - 0.02) / 0.34) * (h - 8)]);
  }
  add(frame, paint, "frame");

  const pins = new Part();
  revolve(pins, V(-IN, 0.138, -0.32), V(1, 0, 0), [[0.017, 0], [0.017, IN * 2]], 10, { side: inRegion("steel") });
  add(pins, steel, "pivot shaft");

  // --- lifting arm ---
  const arm = new Part();
  const P0 = V(0, 0.14, -0.32), P1 = V(0, 0.232, 0.042);
  const dir = P1.clone().sub(P0), len = dir.length(); dir.normalize();
  const upv = dir.clone().cross(V(1, 0, 0)).normalize();
  {
    const w = 0.092, h = 0.048, ch = 0.008;
    const pts = [[w / 2, -h / 2], [w / 2, h / 2 - ch], [w / 2 - ch, h / 2], [-w / 2 + ch, h / 2], [-w / 2, h / 2 - ch], [-w / 2, -h / 2]];
    const v = [0, 41, 51, 122, 132, 173, 262];
    const [x, y] = R.arm;
    extrude(arm, pts, P0, V(1, 0, 0), upv, -0.04, len + 0.02, {
      side: (n, k, z) => [x + 12 + (z + 0.04) * 960, y + v[n + k]],
      cap: (p) => planar("paint")(p[0], -p[1]),
    });
  }
  add(arm, paint, "lifting arm");

  // --- hydraulic cylinder, ram, pump block ---
  const cyl = new Part();
  const B = V(0, 0.142, 0.288), T = V(0, 0.214, 0.008);
  const cd = T.clone().sub(B), cl = cd.length(); cd.normalize();
  revolve(cyl, B, cd, [[0.046, 0], [0.046, 0.112], [0.05, 0.112], [0.05, 0.134]], 16, {
    side: (u, j, b) => {
      const [x, y, w, h] = R.cyl;
      const t = [[0, 0.112], [0.112, 0.113], [0.113, 0.134]][b][j];
      return [x + 2 + u * (w - 4), y + 2 + (t / 0.134) * (h - 4)];
    },
    cap1: discIn("steel", 55),
  });
  revolve(cyl, B.clone().addScaledVector(cd, 0.134), cd, [[0.024, 0], [0.024, cl - 0.134]], 10, { side: (u, j) => { const [x, y] = R.steel; return [x + 4 + u * 120, y + 70 + (1 - j) * 85]; } });
  box(cyl, -0.064, 0.064, 0.118, 0.182, 0.272, 0.336, "steel", "B");
  add(cyl, steel, "cylinder");

  // --- pump handle socket: open tube ---
  const sock = new Part();
  const sd = V(0.12, 0.56, 0.82).normalize();
  const s0 = V(0.04, 0.155, 0.322);
  revolve(sock, s0, sd, [[0.022, 0], [0.022, 0.118], [0.015, 0.118]], 10, { side: (u, j, b) => { const [x, y] = R.steel; return [x + 4 + u * 120, y + 6 + (b ? 4 : j * 100)]; } });
  revolve(sock, s0, sd, [[0.015, 0.118], [0, 0.085]], 10, { side: inRegion("dim") });
  add(sock, steel, "pump handle socket");

  // --- cradle: plate, brackets, tilt screw ---
  const cradle = new Part();
  const hx = 0.19, hz = 0.15, k = 0.028, th = 0.018;
  const plate = [[-hx + k, -hz], [hx - k, -hz], [hx, -hz + k], [hx, hz - k], [hx - k, hz], [-hx + k, hz], [-hx, hz - k], [-hx, -hz + k]];
  const Y0 = 0.247, Z0 = 0.012;
  {
    // outline is in (x, -z)
    const [x, y, w, h] = R.cradle;
    extrude(cradle, plate, V(0, Y0, Z0), V(1, 0, 0), V(0, 0, -1), 0, th, {
      side: (n, k2, t, p, q) => planar("black")((k2 ? 0.5 : -0.5) * Math.hypot(q[0] - p[0], q[1] - p[1]) * 0.55, t - th / 2),
      cap0: (p) => planar("black", 360)(p[0], p[1]),
      cap1: (p) => [x + w / 2 + (p[0] / hx) * (w / 2 - 3), y + h / 2 - (p[1] / hz) * (h / 2 - 3)],
    });
  }
  const bracket = (sx, bend) => {
    const t = 0.014, H = 0.064, ox = hx, ix = hx - 0.062;
    // upright hinges at the foot's outer end
    const s = Math.sin(bend), co = Math.cos(bend), px = ox - t;
    const rot = (dx, dy) => [px + dx * co + dy * s, t - dx * s + dy * co];
    const pts = [[ix, 0], [ox, 0], rot(t, H - t), rot(0, H - t), [px, t], [ix, t]].map(([a, b]) => [sx * a, b]);
    extrude(cradle, pts, V(0, Y0 + th, Z0), V(1, 0, 0), V(0, 1, 0), -0.055, 0.055, {
      skip: [0],
      side: (n, k2, z, p, q) => planar("black")(z, (k2 ? 0.5 : -0.5) * Math.hypot(q[0] - p[0], q[1] - p[1]) + (n % 3 - 1) * 0.02),
      cap: (p) => planar("black")(p[0] - sx * 0.16, -p[1]),
    });
  };
  bracket(-1, 0);
  bracket(1, 0.66);
  // tilt screw and its knob
  const kx = 0.1, kz = -0.085;
  revolve(cradle, V(kx, 0.2, kz), V(0, 1, 0), [[0.008, 0], [0.008, Y0 - 0.2]], 6, { side: inRegion("steel") });
  revolve(cradle, V(kx, 0.184, kz), V(0, 1, 0), [[0.03, 0], [0.03, 0.018]], 10, { side: (u, j) => planar("black")((u - 0.5) * 0.19, j * 0.018), cap0: discIn("black", 28), cap1: discIn("black", 28) });
  const cradleMesh = add(cradle, paint, "cradle");

  // --- chain: flat links lying, upright links between ---
  const chain = new Part();
  const top = Y0 + th;
  const rustUV = () => { const [x, y, w, h] = R.rust; const ox = x + rr(4, w - 84), oy = y + rr(4, h - 34); return (a, b) => [ox + a * 80, oy + b * 30]; };
  // a link: hexagonal ring in the plane (X, Yv), triangular wire standing along N
  const link = (centre, X, Yv, closed) => {
    const N = X.clone().cross(Yv).normalize();
    const L = 0.0118, W = 0.0076, r = 0.0031, hgt = 0.0058;
    const path = [[L, 0], [L * 0.55, W], [-L * 0.55, W], [-L, 0], [-L * 0.55, -W], [L * 0.55, -W]];
    const ring = path.map(([a, b]) => {
      const p = centre.clone().addScaledVector(X, a).addScaledVector(Yv, b);
      const o = X.clone().multiplyScalar(a / (L * L)).addScaledVector(Yv, b / (W * W)).normalize();
      return { o, v: [p.clone().addScaledVector(o, r), p.clone().addScaledVector(N, hgt), p.clone().addScaledVector(o, -r)] };
    });
    const uv = rustUV();
    const norms = (o) => [o.clone().addScaledVector(N, 0.55).normalize(), o.clone().multiplyScalar(-1).addScaledVector(N, 0.55).normalize(), N.clone().multiplyScalar(-1)];
    for (let i = 0; i < 6; i++) {
      const a = ring[i], b = ring[(i + 1) % 6], na = norms(a.o), nb = norms(b.o);
      for (let f = 0; f < (closed ? 3 : 2); f++) {
        const j = (f + 1) % 3;
        chain.tri(a.v[f], b.v[f], b.v[j], na[f], nb[f], nb[f], uv(i / 6, f / 3), uv((i + 1) / 6, f / 3), uv((i + 1) / 6, (f + 1) / 3));
        chain.tri(a.v[f], b.v[j], a.v[j], na[f], nb[f], na[f], uv(i / 6, f / 3), uv((i + 1) / 6, (f + 1) / 3), uv(i / 6, (f + 1) / 3));
      }
    }
  };
  {
    // eight links: from the straight bracket across the plate, over its front edge and straight down the side
    const E = V(-0.094, top, Z0 + hz + 0.002), d = V(0.55, 0, 0.835).normalize();
    const side = d.clone().cross(V(0, 1, 0)).normalize();
    for (let i = 0; i < 5; i++) {
      const back = (4.6 - i) * 0.0222, odd = i % 2;
      const c2 = E.clone().addScaledVector(d, -back).addScaledVector(side, 0.004 * Math.sin(i * 1.7));
      const X = d.clone().applyAxisAngle(V(0, 1, 0), [0.14, -0.1, 0.06, 0.2, -0.05][i]);
      // every other link rides a little on its neighbours
      link(c2.add(V(0, odd ? 0.0028 : 0.0002, 0)), X, V(X.z, 0, -X.x), false);
    }
    const over = V(0.707 * d.x, -0.707, 0.707 * d.z).normalize();
    link(E.clone().add(V(0.001, 0, 0.001)), over, V(d.z, 0, -d.x).normalize(), true);
    link(E.clone().add(V(0.003, -0.022, 0.002)), V(0.05, -1, 0).normalize(), V(1, 0.05, 0).normalize(), false);
    link(E.clone().add(V(0.004, -0.043, 0.005)), V(0, -1, 0), V(0.75, 0, -0.66).normalize(), true);
  }
  const chainMesh = add(chain, new THREE.MeshStandardMaterial({ map, roughness: 0.82, metalness: 0.25 }), "chain");

  // the cradle sits a few degrees off level on its tilt screw
  const tiltC = new THREE.Matrix4().makeTranslation(0, Y0, Z0)
    .multiply(new THREE.Matrix4().makeRotationX(-0.05))
    .multiply(new THREE.Matrix4().makeTranslation(0, -Y0, -Z0));
  cradleMesh.geometry.applyMatrix4(tiltC);
  chainMesh.geometry.applyMatrix4(tiltC);

  // --- casters: three left; the front right one is gone ---
  const WR = 0.05, WW = 0.05, ZC = 0.37, XC = 0.19;
  const caster = (sx, sz, swivel, name) => {
    const w = new Part(), f = new Part();
    const piv = V(sx * XC, 0, sz * ZC);
    const q = new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), swivel);
    const ax = V(1, 0, 0).applyQuaternion(q), fw = V(0, 0, 1).applyQuaternion(q);
    const axle = piv.clone().addScaledVector(fw, -0.016).setY(WR);
    revolve(w, axle.clone().addScaledVector(ax, -WW / 2), ax, [[WR, 0], [WR, WW]], 14, {
      side: inRegion("tread"), cap0: discIn("wheel", 70), cap1: discIn("wheel", 70), phase: Math.PI / 14,
    });
    // fork cheeks, raked from the swivel back to the axle
    const prof = [[-0.033, WR - 0.016], [-0.002, WR - 0.016], [0.042, RY], [-0.03, RY]];
    for (const s of [-1, 1]) {
      extrude(f, prof, piv, fw, V(0, 1, 0), 0, 0.006, {
        skip: [2],
        side: (n, k2, t) => planar("steel")(t * 3, (k2 ? 0.03 : -0.03)),
        cap: (p) => planar("steel")(p[0], 0.06 - p[1]),
      });
      // slide the cheek to its side of the wheel
      const m = fw.clone().cross(V(0, 1, 0)).normalize();
      const want = ax.clone().multiplyScalar(s * (WW / 2 + 0.004));
      const have = m.clone().multiplyScalar(0.003);
      const d = want.sub(have);
      for (let i = f.p.length - (s < 0 ? f.p.length : f.p.length / 2); i < f.p.length; i += 3) { f.p[i] += d.x; f.p[i + 2] += d.z; }
    }
    return [add(w, paint, name + " wheel"), add(f, steel, name + " fork")];
  };
  const wheelA = caster(-1, 1, 0.26, "front left caster");
  const wheelB = caster(1, -1, -0.18, "rear right caster");
  caster(-1, -1, 0.5, "rear left caster");
  // what is left of the fourth: its swivel head, the stem hole dim in it
  const stump = new Part();
  revolve(stump, V(XC - 0.002, RY, ZC), V(0, -1, 0), [[0.035, 0], [0.03, 0.028]], 10, {
    side: (u, j) => { const [x, y] = R.steel; return [x + 4 + u * 120, y + 60 + j * 60]; },
    cap1: discIn("dim", 26),
  });
  const stumpMesh = add(stump, steel, "broken caster head");

  // --- let it settle: two wheels and the bare corner on the ground ---
  const lows = (meshes, m) => {
    let y = Infinity; const v = V(0, 0, 0);
    for (const o of meshes) { const a = o.geometry.attributes.position; for (let i = 0; i < a.count; i++) { v.fromBufferAttribute(a, i).applyMatrix4(m); y = Math.min(y, v.y); } }
    return y;
  };
  const rot = (a, b) => new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(a, 0, b));
  const err = (a, b) => { const m = rot(a, b), s = lows([stumpMesh], m); return [lows(wheelA, m) - s, lows(wheelB, m) - s]; };
  let a = 0.1, b = -0.12;
  for (let it = 0; it < 30; it++) {
    const e = err(a, b), h = 1e-3, ea = err(a + h, b), eb = err(a, b + h);
    const j11 = (ea[0] - e[0]) / h, j12 = (eb[0] - e[0]) / h, j21 = (ea[1] - e[1]) / h, j22 = (eb[1] - e[1]) / h;
    const det = j11 * j22 - j12 * j21;
    if (Math.abs(det) < 1e-9) break;
    a -= 0.7 * (j22 * e[0] - j12 * e[1]) / det;
    b -= 0.7 * (-j21 * e[0] + j11 * e[1]) / det;
  }
  const g = new THREE.Group();
  g.name = "transmission jack";
  const M = rot(a, b), box3 = new THREE.Box3();
  for (const o of out) { o.geometry.applyMatrix4(M); o.geometry.computeBoundingBox(); box3.union(o.geometry.boundingBox); }
  const mid = box3.getCenter(V(0, 0, 0));
  for (const o of out) { o.geometry.translate(-mid.x, -box3.min.y, -mid.z); o.castShadow = o.receiveShadow = true; g.add(o); }
  return g;
}
