// Wet-dry vacuum, baseline: the fewest triangles that still look like experiments/scout/wet-dry-vacuum at 2 m.
import * as THREE from "three";

const SEG = 12;
let seed = 7;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const TEX = 1024;

// texture zones (px): drum wall, lid/head, swatches
const Z = {
  drum: [0, 256, 1024, 384],
  lid: [0, 0, 1024, 256],
  cream: [0, 640, 256, 128],
  grey: [256, 640, 256, 128],
  black: [512, 640, 256, 128],
  rust: [768, 640, 256, 128],
  latch: [0, 768, 256, 128],
  chrome: [256, 768, 256, 128],
  mouth: [512, 768, 128, 128],
  neck: [640, 768, 128, 128],
};

function dabs(ctx, x, y, w, h, n, cols, rmin, rmax, a) {
  for (let i = 0; i < n; i++) {
    ctx.globalAlpha = a * (0.4 + rnd() * 0.6);
    ctx.fillStyle = cols[(rnd() * cols.length) | 0];
    const r = rmin + rnd() * (rmax - rmin);
    ctx.beginPath();
    ctx.arc(x + rnd() * w, y + rnd() * h, r, 0, 7);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}
function speckle(ctx, z, cols, n, a) {
  dabs(ctx, z[0], z[1], z[2], z[3], n, cols, 0.6, 2.2, a);
}
function rustPatch(ctx, cx, cy, rw, rh, drip) {
  const cols = ["#4a2a18", "#5b3720", "#6e4426", "#3a2216"];
  for (let i = 0; i < rw * rh * 0.05; i++) {
    const a = rnd() * 6.28, d = Math.sqrt(rnd());
    const x = cx + Math.cos(a) * rw * d, y = cy + Math.sin(a) * rh * d;
    ctx.globalAlpha = 0.07 + 0.12 * (1 - d);
    ctx.fillStyle = cols[(rnd() * 4) | 0];
    ctx.beginPath(); ctx.arc(x, y, 0.8 + rnd() * 2.4, 0, 7); ctx.fill();
  }
  for (let i = 0; i < rw * 0.4; i++) {
    ctx.globalAlpha = 0.5; ctx.fillStyle = rnd() < 0.3 ? "#a8622e" : "#2c1a10";
    ctx.fillRect(cx + (rnd() - 0.5) * rw * 1.6, cy + (rnd() - 0.5) * rh * 1.4, 1.3, 1.3);
  }
  for (let k = 0; k < drip; k++) {
    const sx = cx + (rnd() - 0.5) * rw * 1.4, len = rh * (1 + rnd() * 2.2);
    for (let t = 0; t < len; t += 2) {
      ctx.globalAlpha = 0.16 * (1 - t / len);
      ctx.fillStyle = "#5a3a22";
      ctx.fillRect(sx + (rnd() - 0.5) * 1.2, cy + t, 2.4 - 1.2 * t / len, 2.2);
    }
  }
  ctx.globalAlpha = 1;
}

function makeTexture() {
  seed = 7;
  const c = document.createElement("canvas");
  c.width = c.height = TEX;
  const g = c.getContext("2d");
  const fill = (z, base, noise, n, a = 0.1) => {
    g.fillStyle = base; g.fillRect(z[0], z[1], z[2], z[3]);
    speckle(g, z, noise, n, a);
  };
  fill(Z.drum, "#aaa89b", ["#8d8b80", "#c3c0b0", "#7c7a70"], 9000, 0.09);
  fill(Z.lid, "#cbc4a6", ["#b3ab8a", "#ddd6b8", "#9a9378"], 6000, 0.09);
  fill(Z.cream, "#c9c2a4", ["#b0a888", "#ddd5b6"], 1500);
  fill(Z.grey, "#8e8d86", ["#74736d", "#a5a49c"], 1500);
  fill(Z.black, "#2a2a2a", ["#1a1a1a", "#3c3c3c"], 1500, 0.2);
  fill(Z.latch, "#b9795a", ["#9b6048", "#c99476"], 1500);
  fill(Z.chrome, "#9c9c96", ["#80807a", "#b8b8b0"], 1500);
  fill(Z.rust, "#5a4332", ["#3a261a", "#4e3622", "#6a5038", "#8a5a30"], 3000, 0.25);

  // ---- drum
  const [dx, dy, dw, dh] = Z.drum;
  g.save(); g.beginPath(); g.rect(dx, dy, dw, dh); g.clip();
  // moulded ribs / panel lines
  g.strokeStyle = "rgba(60,58,50,0.45)"; g.lineWidth = 2;
  for (const yy of [dy + 46, dy + 330]) { g.beginPath(); g.moveTo(dx, yy); g.lineTo(dx + dw, yy); g.stroke(); }
  g.strokeStyle = "rgba(230,228,212,0.3)";
  for (const yy of [dy + 49, dy + 333]) { g.beginPath(); g.moveTo(dx, yy); g.lineTo(dx + dw, yy); g.stroke(); }
  // invented label on the front (u = 0.5)
  g.fillStyle = "#6b6a63"; g.font = "bold 34px sans-serif"; g.textAlign = "center";
  g.fillText("AQUAVAC", 512, dy + 150);
  g.font = "bold 20px sans-serif"; g.fillStyle = "#7a5a46";
  g.fillText("WET / DRY  12 GAL", 512, dy + 180);
  g.fillStyle = "#b9795a"; g.fillRect(430, dy + 192, 164, 6);
  g.globalAlpha = 0.5; g.fillStyle = "#aaa89b"; // worn label
  for (let i = 0; i < 160; i++) g.fillRect(420 + rnd() * 190, dy + 120 + rnd() * 80, 2 + rnd() * 6, 1 + rnd() * 2);
  g.globalAlpha = 1;
  // dried muck: streaks from the rim, wide at top, fading down
  for (let i = 0; i < 70; i++) {
    const x = rnd() * dw, len = 50 + rnd() * 240, w = 2 + rnd() * 7;
    const col = rnd() < 0.5 ? "#5b4a34" : "#6f5d44";
    for (let t = 0; t < len; t += 3) {
      g.globalAlpha = 0.34 * (1 - t / len);
      g.fillStyle = col;
      const ww = w * (1 - 0.6 * t / len);
      g.fillRect(x + Math.sin(t * 0.05 + i) * 1.5 - ww / 2, dy + 20 + t, ww, 3.2);
    }
  }
  // grime tide near the bottom
  for (let i = 0; i < 700; i++) {
    const y = dy + dh - 4 - Math.pow(rnd(), 2.2) * 110;
    g.globalAlpha = 0.12; g.fillStyle = rnd() < 0.5 ? "#4c3d2a" : "#6b5a40";
    g.beginPath(); g.arc(rnd() * dw, y, 1 + rnd() * 3.5, 0, 7); g.fill();
  }
  // scuffs
  for (let i = 0; i < 90; i++) {
    g.globalAlpha = 0.35; g.strokeStyle = rnd() < 0.5 ? "#6e6c62" : "#d0cebf";
    g.lineWidth = 1; g.beginPath();
    const x = rnd() * dw, y = dy + 80 + rnd() * 250;
    g.moveTo(x, y); g.lineTo(x + 6 + rnd() * 18, y + (rnd() - 0.5) * 6); g.stroke();
  }
  g.globalAlpha = 1;
  // rust: bottom edge seam and chipped rim; only a few patches
  rustPatch(g, 130, dy + dh - 14, 60, 12, 5);
  rustPatch(g, 610, dy + dh - 12, 50, 10, 4);
  rustPatch(g, 800, dy + 18, 35, 8, 4);
  rustPatch(g, 260, dy + 20, 22, 6, 3);
  g.restore();

  // ---- lid / head
  const [lx, ly, lw, lh] = Z.lid;
  g.save(); g.beginPath(); g.rect(lx, ly, lw, lh); g.clip();
  // vent slots on the dome (y 0.47..0.50 -> from top of zone)
  g.fillStyle = "#3b3a34";
  for (let i = 0; i < 36; i++) {
    const x = lx + 14 + i * (lw / 36);
    g.fillRect(x, ly + 66, 10, 7);
    g.fillRect(x, ly + 78, 10, 7);
  }
  // yellowing and grime
  for (let i = 0; i < 40; i++) {
    const x = rnd() * lw, len = 20 + rnd() * 80;
    for (let t = 0; t < len; t += 3) {
      g.globalAlpha = 0.2 * (1 - t / len); g.fillStyle = "#5d4c34";
      g.fillRect(x + Math.sin(t * 0.07 + i), ly + 140 + t, 3, 3);
    }
  }
  dabs(g, lx, ly + 130, lw, 120, 600, ["#8a7a58", "#6a5a40"], 1, 4, 0.1);
  g.globalAlpha = 1;
  g.strokeStyle = "rgba(60,55,40,0.4)"; g.lineWidth = 2;
  g.beginPath(); g.moveTo(lx, ly + 128); g.lineTo(lx + lw, ly + 128); g.stroke();
  // small switch plate and label on the front
  g.fillStyle = "#6f6d64"; g.fillRect(480, ly + 100, 64, 18);
  rustPatch(g, 500, ly + 238, 70, 8, 3);
  g.restore();

  // ---- latch swatch: chipped, with grime
  dabs(g, Z.latch[0], Z.latch[1], Z.latch[2], Z.latch[3], 300, ["#5a4a3a", "#e0c8b0"], 1, 4, 0.2);
  // ---- caster swatch dark rust
  rustPatch(g, 896, 704, 120, 50, 3);
  rustPatch(g, 850, 690, 40, 20, 2);

  // inlet face: grey lip round the dark mouth (the octagon is drawn to the lip's own corners)
  const [mx, my, mw] = Z.mouth, mc = mw / 2;
  g.fillStyle = "#8e8d86"; g.fillRect(mx, my, mw, mw);
  g.fillStyle = "#2a2a2a"; g.beginPath();
  for (let k = 0; k < 8; k++) {
    const q = (k / 8) * Math.PI * 2, r = mc * 36 / 47;
    g.lineTo(mx + mc + Math.sin(q) * r, my + mc + Math.cos(q) * r);
  }
  g.fill();
  // the steps the shell no longer models: a dark line under the lid, then the drum's lip and its shadow
  g.fillStyle = "rgba(55,52,42,0.35)"; g.fillRect(Z.drum[0], Z.drum[1], Z.drum[2], 8);
  g.fillStyle = "rgba(235,232,215,0.12)"; g.fillRect(Z.drum[0], Z.drum[1] + 8, Z.drum[2], 26);
  // inlet tube: the lip is a paler end with a dark line behind it (front at the top of the zone)
  const [nx, ny, nw] = Z.neck;
  g.fillStyle = "#83827b"; g.fillRect(nx, ny, nw, nw);
  g.fillStyle = "#97968f"; g.fillRect(nx, ny, nw, 21);
  g.fillStyle = "#6a6962"; g.fillRect(nx, ny + 21, nw, 4);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping;
  t.anisotropy = 4;
  return t;
}

// ---------- geometry: each mesh is a bag of triangles with its own normals and texture places
const V = (x, y, z) => new THREE.Vector3(x, y, z);
// a place in a zone, u and v from 0 to 1 (inset a little)
const zuv = (zone, u, v) => {
  const [x, y, w, h] = Z[zone];
  return [(x + 6 + u * (w - 12)) / TEX, 1 - (y + 6 + (1 - v) * (h - 12)) / TEX];
};
const bag = () => ({ pos: [], nor: [], uv: [] });
function tri(o, p, uv, n) {
  const flat = V().subVectors(p[1], p[0]).cross(V().subVectors(p[2], p[0])).normalize();
  for (let k = 0; k < 3; k++) {
    o.pos.push(p[k].x, p[k].y, p[k].z);
    const m = n ? n[k] : flat;
    o.nor.push(m.x, m.y, m.z);
    o.uv.push(uv[k][0], uv[k][1]);
  }
}
function quad(o, p, uv, n) {
  for (const t of [[0, 1, 2], [0, 2, 3]]) tri(o, t.map((i) => p[i]), t.map((i) => uv[i]), n && t.map((i) => n[i]));
}
const full = (zone) => [[0, 0], [1, 0], [1, 1], [0, 1]].map(([u, v]) => zuv(zone, u, v));

// a polygon pts [a, b] (counter-clockwise) pushed from c0 to c1; at(a, b, c) places it
function prism(o, pts, c0, c1, at, zone) {
  if (THREE.ShapeUtils.isClockWise(pts.map((p) => new THREE.Vector2(...p)))) pts = [...pts].reverse();
  const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
  const x0 = Math.min(...xs), y0 = Math.min(...ys), w = Math.max(...xs) - x0, h = Math.max(...ys) - y0;
  const cuv = (p) => zuv(zone, (p[0] - x0) / w, (p[1] - y0) / h);
  for (const t of THREE.ShapeUtils.triangulateShape(pts.map((p) => new THREE.Vector2(...p)), [])) {
    const [a, b, c] = t.map((i) => pts[i]);
    const ccw = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) > 0;
    const f = ccw ? [a, b, c] : [a, c, b];
    tri(o, f.map((p) => at(p[0], p[1], c1)), f.map(cuv));
    const r = [f[0], f[2], f[1]];
    tri(o, r.map((p) => at(p[0], p[1], c0)), r.map(cuv));
  }
  pts.forEach((p, i) => {
    const q = pts[(i + 1) % pts.length];
    quad(o, [at(p[0], p[1], c0), at(q[0], q[1], c0), at(q[0], q[1], c1), at(p[0], p[1], c1)], full(zone));
  });
}

// a box placed by matrix m; skip names the buried faces ("+x", "-z"...)
function box(o, sx, sy, sz, m, zone, skip = []) {
  const F = {
    "+x": [[1, 0, 0], [0, 0, -1], [0, 1, 0]], "-x": [[-1, 0, 0], [0, 0, 1], [0, 1, 0]],
    "+y": [[0, 1, 0], [1, 0, 0], [0, 0, -1]], "-y": [[0, -1, 0], [1, 0, 0], [0, 0, 1]],
    "+z": [[0, 0, 1], [1, 0, 0], [0, 1, 0]], "-z": [[0, 0, -1], [-1, 0, 0], [0, 1, 0]],
  };
  const h = V(sx / 2, sy / 2, sz / 2);
  for (const [name, [n, u, v]] of Object.entries(F)) {
    if (skip.includes(name)) continue;
    const p = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) =>
      V(n[0] + a * u[0] + b * v[0], n[1] + a * u[1] + b * v[1], n[2] + a * u[2] + b * v[2]).multiply(h).applyMatrix4(m));
    quad(o, p, full(zone));
  }
}
const place = (x, y, z, rx = 0, ry = 0, rz = 0) =>
  new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), V(1, 1, 1));

// drum and lid as one revolved shell. Rings: [radius, height, sides, normal out, normal up]
const RINGS = [
  [0.1725, 0.09, 8, 0.65, -0.76], // foot
  [0.2, 0.14, SEG, 1, -0.15],
  [0.203, 0.425, SEG, 1, 0], // drum's top, under the lid
  [0.212, 0.446, SEG, 0.9, 0.44], // lid's edge
  [0.165, 0.466, SEG, 0.52, 0.85], // dome's base
  [0.118, 0.51, SEG, 0.52, 0.85], // shoulder
  [0.076, 0.527, 8, 0.18, 0.98], // top
];
// the two dents: one corner each, on the column that runs through it
const DENTS = [{ col: 2, y: 0.265, depth: 0.014 }, { col: 8, y: 0.205, depth: 0.009 }];

function shell() {
  const o = bag();
  const ang = (f) => f * Math.PI * 2;
  const P = (r, y, f) => V(r * Math.sin(ang(f)), y, r * Math.cos(ang(f)));
  const N = (out, up, f) => V(out * Math.sin(ang(f)), up, out * Math.cos(ang(f))).normalize();
  // texture runs by height: the drum's zone below 0.425, the lid's above, meeting edge to edge
  const T = (f, y, lid) => [f + 0.5, 1 - (lid
    ? Z.lid[1] + (1 - (y - 0.425) / 0.103) * Z.lid[3]
    : Z.drum[1] + (1 - (y - 0.09) / 0.335) * Z.drum[3]) / TEX];
  for (let j = 0; j < RINGS.length - 1; j++) {
    const lo = RINGS[j], hi = RINGS[j + 1], lid = lo[1] >= 0.425;
    // the face under the lid turns its bottom corners down, so it reads as an overhang
    const low = j === 2 ? [0.97, -0.25] : [lo[3], lo[4]];
    const corner = (ring, n, k) => {
      const f = k / ring[2];
      return { p: P(ring[0], ring[1], f), t: T(f, ring[1], lid), n: N(n[0], n[1], f) };
    };
    const A = (k) => corner(lo, low, k), B = (k) => corner(hi, [hi[3], hi[4]], k);
    const put = (...c) => tri(o, c.map((q) => q.p), c.map((q) => q.t), c.map((q) => q.n));
    // join two rings, whatever their side counts
    for (let i = 0, k = 0; i < lo[2] || k < hi[2]; ) {
      const d = j === 1 && i === k && DENTS.find((q) => q.col === i || q.col === i + 1);
      if (d) {
        const p = [A(i), A(i + 1), B(k + 1), B(k)];
        const mid = {
          p: P(0.2 - d.depth, d.y, d.col / SEG), t: T(d.col / SEG, d.y),
          n: N(1, 0.14, d.col / SEG), // leaning, so the hollow catches the light unevenly
        };
        const c = (x) => (x < 0 ? mid : p[x]);
        for (const f of d.col === i + 1 ? [[0, 1, -1], [0, -1, 3], [-1, 2, 3]] : [[0, 1, -1], [1, 2, -1], [-1, 2, 3]])
          put(...f.map(c));
        i++; k++;
      } else if (k >= hi[2] || (i < lo[2] && (i + 1) / lo[2] <= (k + 1) / hi[2] + 1e-9)) {
        put(A(i), A(i + 1), B(k)); i++;
      } else {
        put(A(i), B(k + 1), B(k)); k++;
      }
    }
  }
  for (const [ring, up] of [[RINGS[0], false], [RINGS[RINGS.length - 1], true]]) {
    const n = ring[2];
    for (let k = 1; k < n - 1; k++) {
      const c = up ? [0, k, k + 1] : [0, k + 1, k];
      tri(o, c.map((i) => P(ring[0], ring[1], i / n)), c.map((i) => T(i / n, ring[1], up)), c.map(() => V(0, up ? 1 : -1, 0)));
    }
  }
  return o;
}

// a section [x, n] swept along a path [z, y]; smooth shading, ends left open
function sweep(o, path, section, zone) {
  const m = section.length;
  const rows = path.map((p, i) => {
    const a = path[Math.max(0, i - 1)], b = path[Math.min(path.length - 1, i + 1)];
    let tz = b[0] - a[0], ty = b[1] - a[1];
    const l = Math.hypot(tz, ty); tz /= l; ty /= l;
    return section.map((s) => V(s[0], p[1] + tz * s[1], p[0] - ty * s[1]));
  });
  const nor = rows.map((r) => r.map(() => V(0, 0, 0)));
  const faces = [];
  for (let i = 0; i < path.length - 1; i++)
    for (let k = 0; k < m; k++) {
      const a = [i, k, k / m], b = [i, (k + 1) % m, (k + 1) / m], c = [i + 1, k, k / m], d = [i + 1, (k + 1) % m, (k + 1) / m];
      faces.push([a, b, c], [b, d, c]);
    }
  for (const f of faces) {
    const p = f.map(([i, k]) => rows[i][k]);
    const n = V().subVectors(p[1], p[0]).cross(V().subVectors(p[2], p[0]));
    for (const [i, k] of f) nor[i][k].add(n);
  }
  nor.forEach((r) => r.forEach((n) => n.normalize()));
  for (const f of faces)
    tri(o, f.map(([i, k]) => rows[i][k]), f.map(([i, , u]) => zuv(zone, u, i / (path.length - 1))), f.map(([i, k]) => nor[i][k]));
  return rows;
}

function handle() {
  const o = bag();
  sweep(o, [[-0.127, 0.485], [-0.105, 0.539], [-0.047, 0.5565], [0.047, 0.5565], [0.105, 0.539], [0.127, 0.485]],
    [[-0.028, -0.0125], [0.028, -0.0125], [0.028, 0.0125], [-0.028, 0.0125]], "cream");
  // switch block on the front of the dome
  box(o, 0.06, 0.026, 0.03, place(0, 0.493, 0.138, -0.9), "grey", ["-z"]);
  return o;
}

function inlet() {
  const o = bag();
  const P = (r, z, k) => { const q = (k / 8) * Math.PI * 2; return V(r * Math.sin(q), 0.365 - r * Math.cos(q), z); };
  const N = (k) => { const q = (k / 8) * Math.PI * 2; return V(Math.sin(q), -Math.cos(q), 0); };
  for (let k = 0; k < 8; k++)
    quad(o, [P(0.043, 0.19, k), P(0.043, 0.19, k + 1), P(0.046, 0.282, k + 1), P(0.046, 0.282, k)],
      [[k, 0], [k + 1, 0], [k + 1, 1], [k, 1]].map(([u, v]) => zuv("neck", u / 8, v)), [N(k), N(k + 1), N(k + 1), N(k)]);
  const [mx, my, mw] = Z.mouth;
  const muv = (k) => { const q = (k / 8) * Math.PI * 2; return [(mx + mw / 2 + Math.sin(q) * mw / 2) / TEX, 1 - (my + mw / 2 + Math.cos(q) * mw / 2) / TEX]; };
  for (let k = 1; k < 7; k++) tri(o, [0, k, k + 1].map((i) => P(0.046, 0.282, i)), [0, k, k + 1].map(muv));
  return o;
}

function latches() {
  const o = bag();
  // strap and its grip as one L; the left one shut, the right one snapped open
  const L = [[-0.007, 0], [-0.007, -0.108], [0.015, -0.108], [0.015, -0.088], [0.007, -0.088], [0.007, 0]];
  for (const m of [place(-0.232, 0.442, 0), place(0.232, 0.442, 0, 0, 0, 0.95)])
    prism(o, L, -0.018, 0.018, (x, y, z) => V(x, y, z).applyMatrix4(m), "latch");
  for (const s of [-1, 1]) {
    const inner = [s > 0 ? "-x" : "+x"];
    box(o, 0.04, 0.026, 0.05, place(s * 0.21, 0.438, 0), "grey", inner); // lid hook
  }
  for (const sx of [-1, 1])
    box(o, 0.031, 0.03, 0.05, place(sx * 0.2055, 0.376, 0), "grey", [sx > 0 ? "-x" : "+x"]); // drum catch
  return o;
}

function base() {
  const o = bag();
  for (let k = 0; k < 2; k++)
    box(o, 0.4, 0.016, 0.05, place(0, 0.082, 0, 0, Math.PI / 4 + k * Math.PI / 2), "grey");
  const swivel = [0.4, -0.3, 0.9, -0.7];
  let ci = 0;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const m = place(sx * 0.14, 0, sz * 0.14, 0, swivel[ci++]);
    const at = (x, y, z) => V(x, y, z).applyMatrix4(m);
    // fork: top, both cheeks and the swivel stem as one tapered block, narrow where it meets the arm
    const F = (sx, top, front) => at(sx * (top ? 0.012 : 0.019), top ? 0.074 : 0.018, top ? (front ? 0.025 : -0.009) : (front ? 0.033 : 0.007));
    for (const c of [
      [[-1, 0, 1], [1, 0, 1], [1, 1, 1], [-1, 1, 1]], [[1, 0, 0], [-1, 0, 0], [-1, 1, 0], [1, 1, 0]],
      [[1, 0, 1], [1, 0, 0], [1, 1, 0], [1, 1, 1]], [[-1, 0, 0], [-1, 0, 1], [-1, 1, 1], [-1, 1, 0]],
      [[-1, 1, 1], [1, 1, 1], [1, 1, 0], [-1, 1, 0]], [[-1, 0, 0], [1, 0, 0], [1, 0, 1], [-1, 0, 1]],
    ]) quad(o, c.map((q) => F(...q)), full("rust"));
    // wheel: eight sides without the corner buried at the top of the fork
    const Q = [0, 45, 135, 180, 225, 270, 315].map((d) => (d * Math.PI) / 180);
    const q = (k) => Q[k % 7];
    const W = (x, k) => at(x, 0.028 + 0.0285 * Math.sin(q(k)), 0.02 + 0.0285 * Math.cos(q(k)));
    const N = (k) => V(0, Math.sin(q(k)), Math.cos(q(k))).transformDirection(m);
    for (let k = 0; k < 7; k++)
      quad(o, [W(-0.011, k), W(-0.011, k + 1), W(0.011, k + 1), W(0.011, k)].reverse(),
        [[k / 7, 0], [(k + 1) / 7, 0], [(k + 1) / 7, 1], [k / 7, 1]].map(([u, v]) => zuv("black", u, v)).reverse(),
        [N(k), N(k + 1), N(k + 1), N(k)].reverse());
    const cuv = (k) => zuv("black", 0.5 + 0.5 * Math.cos(q(k)), 0.5 + 0.5 * Math.sin(q(k)));
    for (let k = 1; k < 6; k++) {
      // seen from +x, growing angle runs clockwise
      tri(o, [0, k + 1, k].map((i) => W(0.011, i)), [0, k + 1, k].map(cuv));
      tri(o, [0, k, k + 1].map((i) => W(-0.011, i)), [0, k, k + 1].map(cuv));
    }
  }
  return o;
}

function cord() {
  const o = bag(), R = 0.0095;
  const rows = sweep(o, [[-0.1, 0.488], [-0.15, 0.494], [-0.19, 0.484], [-0.2, 0.47]],
    [[0, R], [-0.866 * R, -0.5 * R], [0.866 * R, -0.5 * R]], "black");
  const end = rows[rows.length - 1];
  const out = V().subVectors(end[1], end[0]).cross(V().subVectors(end[2], end[0])).y < 0;
  tri(o, out ? end : [end[0], end[2], end[1]], [0, 1, 2].map(() => zuv("black", 0.5, 0.5)));
  return o;
}

export default function make(step) {
  if (step === "under") return null;
  const mat = new THREE.MeshStandardMaterial({ map: makeTexture(), roughness: 0.78, metalness: 0.05 });
  const g = new THREE.Group();
  const parts = { "drum-and-lid": shell(), handle: handle(), inlet: inlet(), latches: latches(), base: base(), cord: cord() };
  for (const [name, o] of Object.entries(parts)) {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(o.pos, 3));
    geo.setAttribute("normal", new THREE.Float32BufferAttribute(o.nor, 3));
    geo.setAttribute("uv", new THREE.Float32BufferAttribute(o.uv, 2));
    const m = new THREE.Mesh(geo, mat);
    m.name = name;
    g.add(m);
  }
  return g;
}
