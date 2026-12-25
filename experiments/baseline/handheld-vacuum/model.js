// Handheld vacuum, baseline: the scout model's shape and paint with far fewer triangles.
import * as THREE from "three";

// Zones on the 1024 canvas (x, y, w, h in px)
const Z = {
  motor: [0, 0, 512, 512],
  cup: [512, 0, 512, 512],
  dark: [0, 512, 256, 256],
  grip: [256, 512, 256, 256],
  chrome: [512, 512, 256, 256],
  accent: [768, 512, 256, 256],
  nozzle: [0, 768, 512, 256],
  handle: [512, 768, 512, 256],
};

function rng(seed) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

// The detailed model's painting, unchanged.
function paintOld() {
  const S = 1024;
  const cv = typeof document !== "undefined" ? document.createElement("canvas") : new OffscreenCanvas(S, S);
  cv.width = cv.height = S;
  const g = cv.getContext("2d");
  const R = rng(7);
  const zone = (k, fn) => {
    const [x, y, w, h] = Z[k];
    g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.translate(x, y);
    fn(w, h); g.restore();
  };
  const dabs = (w, h, n, cols, rmin, rmax, a) => {
    for (let i = 0; i < n; i++) {
      g.globalAlpha = a * (0.4 + R() * 0.6);
      g.fillStyle = cols[(R() * cols.length) | 0];
      const r = rmin + R() * (rmax - rmin);
      g.beginPath(); g.ellipse(R() * w, R() * h, r, r * (0.5 + R()), R() * 3, 0, 7); g.fill();
    }
    g.globalAlpha = 1;
  };
  const cream = (w, h, base) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    dabs(w, h, 260, ["#e0d5b6", "#b4a67f", "#c4b690"], 3, 18, 0.12);
    // dirt streaks along the length
    for (let i = 0; i < 18; i++) {
      const x = R() * w, y = R() * h * 0.7, l = 30 + R() * 120;
      const gr = g.createLinearGradient(0, y, 0, y + l);
      gr.addColorStop(0, "rgba(90,78,50,0.22)"); gr.addColorStop(1, "rgba(90,78,50,0)");
      g.fillStyle = gr; g.fillRect(x, y, 3 + R() * 6, l);
    }
    // scuffs
    g.strokeStyle = "rgba(70,62,45,0.35)"; g.lineWidth = 1.5;
    for (let i = 0; i < 25; i++) {
      const x = R() * w, y = R() * h; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 8 + R() * 25, y + (R() - 0.5) * 8); g.stroke();
    }
  };
  zone("motor", (w, h) => {
    cream(w, h, "#cdbf9c");
    // faded teal band round the motor housing
    g.fillStyle = "#6f9792"; g.fillRect(0, h * 0.42, w, h * 0.09);
    dabs(w, h, 80, ["#cdbf9c", "#4e6e6a"], 3, 10, 0.25);
    g.fillStyle = "rgba(255,255,255,0.35)"; g.fillRect(0, h * 0.42, w, 2);
  });
  zone("nozzle", (w, h) => {
    cream(w, h, "#d0c2a0");
    // dust-darkened tip end (bottom of the zone = tip direction is t=0 -> top)
    const gr = g.createLinearGradient(0, 0, 0, h * 0.4);
    gr.addColorStop(0, "rgba(60,54,44,0.55)"); gr.addColorStop(1, "rgba(60,54,44,0)");
    g.fillStyle = gr; g.fillRect(0, 0, w, h * 0.4);
  });
  zone("handle", (w, h) => {
    cream(w, h, "#cbbd9a");
    g.fillStyle = "rgba(235,225,195,0.35)"; g.fillRect(0, h * 0.35, w, h * 0.2);
  });
  zone("cup", (w, h) => {
    g.fillStyle = "#b7bfbb"; g.fillRect(0, 0, w, h);
    // packed grey fluff seen through the plastic
    dabs(w, h, 700, ["#8a8984", "#a09e98", "#6f6e6a", "#bdbab2", "#7b7a76"], 6, 30, 0.55);
    dabs(w, h, 300, ["#5e5d5a", "#d0ccc2"], 2, 8, 0.45);
    // clearer band along the top (u 0.18..0.32), fluff thinner
    g.fillStyle = "rgba(196,210,210,0.75)"; g.fillRect(w * 0.18, 0, w * 0.14, h);
    dabs(w * 0.14, h, 40, ["#9a9892"], 4, 12, 0.3);
    // cracks
    const crack = (x, y, dx, dy, n, wd) => {
      g.lineJoin = "round";
      const pts = [[x, y]];
      for (let i = 0; i < n; i++) { x += dx + (R() - 0.5) * 22; y += dy + (R() - 0.5) * 14; pts.push([x, y]); }
      for (const [col, lw] of [["rgba(235,238,235,0.7)", wd + 2.5], ["#2b2c2c", wd]]) {
        g.strokeStyle = col; g.lineWidth = lw; g.beginPath();
        pts.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.stroke();
      }
      return pts;
    };
    const p1 = crack(w * 0.06, 20, 5, 36, 12, 3);
    crack(p1[5][0], p1[5][1], 14, 12, 6, 2.2);
    crack(p1[8][0], p1[8][1], -14, 14, 5, 2);
    crack(w * 0.97, h * 0.4, -6, 30, 7, 2.4);
    // grimy rim at both ends
    for (const [a, b] of [[0, 0.06], [0.94, 1]]) { g.fillStyle = "rgba(50,48,44,0.35)"; g.fillRect(0, h * a, w, h * (b - a)); }
  });
  zone("dark", (w, h) => {
    g.fillStyle = "#4b4c4b"; g.fillRect(0, 0, w, h);
    dabs(w, h, 120, ["#5e5f5d", "#383938"], 3, 12, 0.3);
    g.strokeStyle = "rgba(170,170,160,0.3)"; g.lineWidth = 1.2;
    for (let i = 0; i < 18; i++) { const x = R() * w, y = R() * h; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 6 + R() * 18, y + 3); g.stroke(); }
  });
  zone("grip", (w, h) => {
    g.fillStyle = "#3d3e3d"; g.fillRect(0, 0, w, h);
    for (let y = 6; y < h; y += 14) { g.fillStyle = "#2a2a2a"; g.fillRect(0, y, w, 5); g.fillStyle = "#59595a"; g.fillRect(0, y + 6, w, 2); }
    dabs(w, h, 100, ["#6e6e68"], 4, 14, 0.18);
  });
  zone("chrome", (w, h) => {
    g.fillStyle = "#a8a9a5"; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 90; i++) { g.fillStyle = R() < 0.5 ? "rgba(255,255,255,0.18)" : "rgba(60,60,58,0.18)"; g.fillRect(0, R() * h, w, 1 + R() * 2); }
    dabs(w, h, 160, ["#6b5640", "#8a735a"], 1, 5, 0.3);
  });
  zone("accent", (w, h) => {
    g.fillStyle = "#c68e5c"; g.fillRect(0, 0, w, h);
    dabs(w, h, 80, ["#a97650", "#dbb088"], 3, 14, 0.3);
  });
  return cv;
}

const PAD = 5;
const TAU = Math.PI * 2;
const sgn = (v) => (v < 0 ? -1 : 1);
const V = (x, y, z) => new THREE.Vector3(x, y, z);

// Cross-section of the body, as fractions of half width and half height. Flat bottom, soft top corners.
const SEC = [[0.56, -1], [0.98, -0.52], [0.99, 0.35], [0.81, 0.81], [0.38, 1],
  [-0.38, 1], [-0.81, 0.81], [-0.99, 0.35], [-0.98, -0.52], [-0.56, -1]];

// Where a point of the section sat round the detailed model's 12-sided ring (0..1 turns from +x).
const OLD = Array.from({ length: 12 }, (_, k) => {
  const a = (TAU * k) / 12, c = Math.cos(a), s = Math.sin(a);
  return [sgn(c) * Math.abs(c) ** (2 / 3), sgn(s) * Math.abs(s) ** (2 / 3)];
});
function oldU(x, y) {
  for (let k = 0; k < 12; k++) {
    const [ax, ay] = OLD[k], [bx, by] = OLD[(k + 1) % 12];
    const ex = bx - ax, ey = by - ay, d = x * ey - y * ex;
    if (Math.abs(d) < 1e-9) continue;
    const t = (ax * ey - ay * ex) / d, f = (ax * y - ay * x) / d;
    if (t > 0 && f >= -1e-6 && f <= 1 + 1e-6) return (k + f) / 12;
  }
  return 0;
}
// The same, counted from the first corner, so the seam lies underneath.
const U0 = oldU(...SEC[0]);
const bodyU = (x, y) => (oldU(x, y) - U0 + 1) % 1;

// Vent slots: z of each (mm), about 6 wide, from y 37 to 65.
const SLOTS = [-24, -36, -48];
const MOTOR = { z0: 42, z1: -110 };

function makeTexture() {
  const old = paintOld();
  const S = 1024;
  const cv = typeof document !== "undefined" ? document.createElement("canvas") : new OffscreenCanvas(S, S);
  cv.width = cv.height = S;
  const g = cv.getContext("2d");
  g.drawImage(old, 0, 0);

  // the motor band also carries the chrome collar in front of it
  const tmp = typeof document !== "undefined" ? document.createElement("canvas") : new OffscreenCanvas(512, 512);
  tmp.width = tmp.height = 512;
  const t = tmp.getContext("2d");
  const hc = Math.round(PAD + (13 / (MOTOR.z0 - MOTOR.z1)) * (512 - 2 * PAD));
  const [mx, my] = Z.motor;
  t.drawImage(old, mx, my, 512, 512, 0, hc, 512, 512 - hc);
  t.drawImage(old, ...Z.chrome, 0, 0, 512, hc);

  // turn the body pictures so that they start at the seam
  const turn = (img, sx, sy, zone) => {
    const [x, y, w, h] = zone, span = w - 2 * PAD, off = PAD + ((U0 * span) % span);
    g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
    for (const d of [-span, 0, span]) g.drawImage(img, sx, sy, w, h, x - off + PAD + d, y, w, h);
    g.restore();
  };
  turn(tmp, 0, 0, Z.motor);
  for (const k of ["cup", "nozzle", "dark"]) turn(old, Z[k][0], Z[k][1], Z[k]);

  // vent slots, painted on both sides
  const px = (u) => mx + PAD + u * (512 - 2 * PAD);
  const py = (z) => my + PAD + ((MOTOR.z0 - z) / (MOTOR.z0 - MOTOR.z1)) * (512 - 2 * PAD);
  const cy = 50, hh = 50;
  for (const [a, b] of [[1, 2], [8, 7]]) {
    const ya = cy + SEC[a][1] * hh, yb = cy + SEC[b][1] * hh;
    const ua = bodyU(...SEC[a]), ub = bodyU(...SEC[b]);
    const uAt = (y) => ua + ((y - ya) / (yb - ya)) * (ub - ua);
    const x0 = px(Math.min(uAt(37), uAt(65))), x1 = px(Math.max(uAt(37), uAt(65)));
    for (const z of SLOTS) {
      g.fillStyle = "#3f403f"; g.fillRect(x0, py(z + 3.2), x1 - x0, py(z - 3.2) - py(z + 3.2));
    }
  }

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

const texUV = (key, u, v) => {
  const [zx, zy, zw, zh] = Z[key];
  return [(zx + PAD + u * (zw - 2 * PAD)) / 1024, 1 - (zy + PAD + v * (zh - 2 * PAD)) / 1024];
};
const mid = (key) => texUV(key, 0.5, 0.5);

// A list of triangles; each corner is { p, n, uv }. Winding follows the normals given.
function mesh(tris, mat, name) {
  const pos = [], nrm = [], uv = [];
  const e = V(), f = V();
  for (let [a, b, c] of tris) {
    e.subVectors(b.p, a.p); f.subVectors(c.p, a.p); e.cross(f);
    if (e.dot(a.n.clone().add(b.n).add(c.n)) < 0) [b, c] = [c, b];
    for (const q of [a, b, c]) {
      pos.push(q.p.x / 1000, q.p.y / 1000, q.p.z / 1000);
      nrm.push(q.n.x, q.n.y, q.n.z); uv.push(...q.uv);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("normal", new THREE.Float32BufferAttribute(nrm, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  const m = new THREE.Mesh(geo, mat);
  m.name = name;
  return m;
}

// Body rings along z (mm).
const ring = (z, w, h, cy) => ({ z, w, h, cy, pts: SEC.map(([x, y]) => ({ s: [x, y], p: V((x * w) / 2, cy + (y * h) / 2, z) })) });

// One smooth run of rings. Normals come from the rounded section and the slope along z.
function run(rings, key, vOf) {
  const out = rings.map((r) => r.pts.map((q) => ({ ...q })));
  out.forEach((row, i) => row.forEach((q, k) => {
    const r = rings[i], [x, y] = q.s;
    const flat = V((sgn(x) * x * x) / (r.w / 2), (sgn(y) * y * y) / (r.h / 2), 0).normalize();
    let slope = 0, n = 0;
    for (const j of [i - 1, i + 1]) {
      if (!rings[j]) continue;
      const d = rings[j].pts[k].p.clone().sub(r.pts[k].p);
      slope += (flat.x * d.x + flat.y * d.y) / d.z; n++;
    }
    q.n = V(flat.x, flat.y, -slope / n).normalize();
    q.uv = texUV(key, bodyU(x, y), vOf(r.z));
  }));
  return out;
}

// Two rings joined; the closing face takes u = 1 on the far side of the seam.
function band(a, b, key) {
  const tris = [], n = a.length;
  const wrap = (q) => ({ ...q, uv: [texUV(key, 1, 0)[0], q.uv[1]] });
  for (let k = 0; k < n; k++) {
    const l = (k + 1) % n, last = l === 0;
    const a1 = last ? wrap(a[l]) : a[l], b1 = last ? wrap(b[l]) : b[l];
    tris.push([a[k], a1, b[k]], [a1, b1, b[k]]);
  }
  return tris;
}

const along = (z0, z1) => (z) => (z0 - z) / (z0 - z1);

function body(mat) {
  const parts = [];

  // nozzle, with the chipped corner on the +x side of the tip
  const tip = ring(200, 62, 22, 41);
  const n1 = run([tip, ring(162, 76, 39, 44), ring(128, 98, 80, 40)], "nozzle", along(200, 128));
  const t = n1[0];
  const moveTip = (k, x, y, dz) => {
    t[k].p.set((x * tip.w) / 2, tip.cy + (y * tip.h) / 2, tip.z + dz);
    t[k].uv = texUV("nozzle", bodyU(x, y), 0);
  };
  moveTip(1, 0.95, -0.6, -6);
  moveTip(2, 0.95, 0.55, -5);
  const notch = { n: V(1, 0, 0.3).normalize(), p: V(tip.w / 2 - 0.5, tip.cy, tip.z - 9), uv: texUV("nozzle", bodyU(1, 0), 0) };
  const nose = band(t, n1[1], "nozzle");
  // the +x face of the first band (corners 1 and 2) takes the notch's extra triangle
  nose.splice(2, 2, [t[1], notch, n1[1][1]], [notch, n1[1][2], n1[1][1]], [notch, t[2], n1[1][2]]);
  const front = V(0, 0, 1);
  const loop = [t[0], t[1], notch, ...t.slice(2)].map((q) => ({ p: q.p, n: front, uv: mid("dark") }));
  const at = 9; // fan from a corner on the far side from the chip
  const mouth = [];
  for (let i = 1; i < loop.length - 1; i++) mouth.push([loop[at], loop[(at + i) % loop.length], loop[(at + i + 1) % loop.length]]);
  parts.push(mesh([...nose, ...band(n1[1], n1[2], "nozzle"), ...mouth], mat, "nozzle"));

  // dust cup
  const cupEnd = ring(42, 105, 91, 45.5);
  const c = run([ring(128, 98, 80, 40), ring(118, 105, 91, 45.5), cupEnd], "cup", along(128, 42));
  parts.push(mesh([...band(c[0], c[1], "cup"), ...band(c[1], c[2], "cup")], mat, "dust cup"));

  // motor housing, with the collar's step at its front
  const collar = ring(42, 111, 96, 48);
  const m = run([collar, ring(-30, 113.5, 101, 50.5), ring(-110, 94, 80, 40)], "motor", along(MOTOR.z0, MOTOR.z1));
  const stepRow = (r) => r.pts.map((q) => ({ p: q.p, n: front, uv: mid("chrome") }));
  // the bottom edge of the step is a straight line: no face there
  const step = band(stepRow(cupEnd), stepRow(collar), "chrome").slice(0, -2);
  parts.push(mesh([...step, ...band(m[0], m[1], "motor"), ...band(m[1], m[2], "motor")], mat, "motor housing"));

  // battery block
  const last = ring(-200, 74, 68, 34);
  const b = run([ring(-110, 94, 80, 40), ring(-128, 82, 74, 37), last], "dark", along(-110, -200));
  const back = last.pts.map((q) => ({ p: q.p, n: V(0, 0, -1), uv: mid("dark") }));
  const end = [];
  for (let i = 1; i < back.length - 1; i++) end.push([back[0], back[i], back[i + 1]]);
  parts.push(mesh([...band(b[0], b[1], "dark"), ...band(b[1], b[2], "dark"), ...end], mat, "battery block"));
  return parts;
}

// Handle: one tube over the arch, the grip painted on its top and standing 1.5 mm proud.
function handle(mat) {
  const path = [[84, -30], [126, -39], [148, -51], [161, -68], [167, -92], [167, -148], [161, -167], [148, -177], [130, -180.5], [62, -182]];
  const GRIP = [3, 6];
  const sec = [[1, 0.45], [0.57, 1], [-0.57, 1], [-1, 0.45], [-1, -0.45], [-0.57, -1], [0.57, -1], [1, -0.45]];
  const cum = [0];
  for (let i = 1; i < path.length; i++) cum.push(cum[i - 1] + Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]));
  const dir = (a, b) => V(0, path[b][0] - path[a][0], path[b][1] - path[a][1]).normalize();
  const rings = path.map((c, i) => {
    const d0 = i ? dir(i - 1, i) : dir(i, i + 1), d1 = i < path.length - 1 ? dir(i, i + 1) : d0;
    const tg = d0.clone().add(d1).normalize();
    const mitre = 1 / Math.max(0.5, tg.dot(d0));
    const side = V(0, tg.z, -tg.y); // in the arch's plane, across the tube
    const grip = i >= GRIP[0] && i <= GRIP[1];
    const hw = (grip ? 41 : 38) / 2, ht = (grip ? 28 : 25) / 2;
    return sec.map(([x, y]) => ({
      p: V(x * hw, c[0], c[1]).addScaledVector(side, y * ht * mitre),
      n: V((sgn(x) * Math.abs(x) ** 1.86) / hw, 0, 0).addScaledVector(side, (sgn(y) * Math.abs(y) ** 1.86) / ht).normalize(),
    }));
  });
  const tris = [];
  for (let i = 0; i < path.length - 1; i++) {
    const grip = i >= GRIP[0] && i < GRIP[1], key = grip ? "grip" : "handle";
    const v = (j) => (grip ? (cum[j] - cum[GRIP[0]]) / (cum[GRIP[1]] - cum[GRIP[0]]) : cum[j] / cum[path.length - 1]);
    for (let k = 0; k < sec.length; k++) {
      const q = (j, kk) => ({ ...rings[j][kk % sec.length], uv: texUV(key, kk / sec.length, v(j)) });
      tris.push([q(i, k), q(i, k + 1), q(i + 1, k)], [q(i, k + 1), q(i + 1, k + 1), q(i + 1, k)]);
    }
  }
  return mesh(tris, mat, "handle");
}

// A box with no underside, for the button and the latch.
function knob(mat, name, w, y0, y1, z, d, key) {
  const x = w / 2, a = z + d / 2, b = z - d / 2, uv = mid(key);
  const face = (n, ...pts) => {
    const c = pts.map((p) => ({ p: V(...p), n: V(...n), uv }));
    return [[c[0], c[1], c[2]], [c[0], c[2], c[3]]];
  };
  return mesh([
    ...face([0, 1, 0], [-x, y1, a], [x, y1, a], [x, y1, b], [-x, y1, b]),
    ...face([0, 0, 1], [-x, y0, a], [x, y0, a], [x, y1, a], [-x, y1, a]),
    ...face([0, 0, -1], [x, y0, b], [-x, y0, b], [-x, y1, b], [x, y1, b]),
    ...face([1, 0, 0], [x, y0, a], [x, y0, b], [x, y1, b], [x, y1, a]),
    ...face([-1, 0, 0], [-x, y0, b], [-x, y0, a], [-x, y1, a], [-x, y1, b]),
  ], mat, name);
}

export default function make(step) {
  if (step) return null; // no "under" version in the light process
  const mat = new THREE.MeshStandardMaterial({ map: makeTexture(), roughness: 0.72, metalness: 0.0 });
  const group = new THREE.Group();
  group.add(
    ...body(mat),
    handle(mat),
    knob(mat, "power button", 18, 96.5, 104.5, 6, 20, "accent"),
    knob(mat, "cup latch", 18, 89, 95, 58, 22, "chrome"),
  );
  group.name = "handheld vacuum";
  return group;
}
