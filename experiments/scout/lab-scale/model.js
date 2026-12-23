// A triple beam balance, found as junk. Metres, Y up, front +Z, pan at -X.
import * as THREE from "three";
import { toCreasedNormals } from "three/addons/utils/BufferGeometryUtils.js";

const SIZE = 1024;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
let seed = 7;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const rr = (a, b) => a + (b - a) * rnd();

// ---------- panels: each holds triangles and its own piece of the one texture ----------
function builder() {
  const panels = [];
  const panel = (kind, density, opts = {}) => {
    const p = { kind, density, opts, tris: [] };
    p.tri = (a, b, c, ua, ub, uc) => p.tris.push([a, b, c, ua, ub, uc]);
    // a quad, wound so it faces along `out`
    p.quad = (q, uv, out) => {
      const n = q[2].clone().sub(q[0]).cross(q[3].clone().sub(q[1]));
      const f = n.dot(out) < 0;
      const add = (i, j, k) => {
        if (q[i].distanceTo(q[j]) < 1e-6 || q[j].distanceTo(q[k]) < 1e-6 || q[i].distanceTo(q[k]) < 1e-6) return;
        f ? p.tri(q[i], q[k], q[j], uv[i], uv[k], uv[j]) : p.tri(q[i], q[j], q[k], uv[i], uv[j], uv[k]);
      };
      add(0, 1, 2); add(0, 2, 3);
    };
    p.face = (a, b, c, ua, ub, uc, out) => {
      const n = b.clone().sub(a).cross(c.clone().sub(a));
      n.dot(out) < 0 ? p.tri(a, c, b, ua, uc, ub) : p.tri(a, b, c, ua, ub, uc);
    };
    panels.push(p);
    return p;
  };
  return { panels, panel };
}

const centre = (ring) => ring.reduce((s, v) => s.add(v), V(0, 0, 0)).divideScalar(ring.length);

// Skin between rings. groups = [{panel, edges:[j...]}]: u runs along the rings, v across the edges.
function loft(rings, groups) {
  const along = [0];
  for (let i = 1; i < rings.length; i++)
    along.push(along[i - 1] + centre(rings[i]).distanceTo(centre(rings[i - 1])) || along[i - 1]);
  const n = rings[0].length;
  for (const { panel, edges } of groups) {
    for (let i = 0; i < rings.length - 1; i++) {
      let va = 0, vb = 0;
      const ca = centre(rings[i]), cb = centre(rings[i + 1]), c = ca.add(cb).multiplyScalar(0.5);
      for (const j of edges) {
        const k = (j + 1) % n;
        const q = [rings[i][j], rings[i + 1][j], rings[i + 1][k], rings[i][k]];
        const wa = q[0].distanceTo(q[3]), wb = q[1].distanceTo(q[2]);
        const mid = q[0].clone().add(q[1]).add(q[2]).add(q[3]).multiplyScalar(0.25);
        panel.quad(q, [[along[i], va], [along[i + 1], vb], [along[i + 1], vb + wb], [along[i], va + wa]], mid.sub(c));
        va += wa; vb += wb;
      }
    }
  }
}

// flat cap over a convex ring
function cap(ring, panel, out, map) {
  for (let i = 1; i < ring.length - 1; i++)
    panel.face(ring[0], ring[i], ring[i + 1], map(ring[0]), map(ring[i]), map(ring[i + 1]), out);
}

// extrude an XY outline between z0 and z1
function extrude(outline, z0, z1, front, back, side) {
  const tris = THREE.ShapeUtils.triangulateShape(outline.map(([x, y]) => new THREE.Vector2(x, y)), []);
  const area = outline.reduce((s, [x, y], i) => { const [a, b] = outline[(i + 1) % outline.length]; return s + x * b - a * y; }, 0);
  for (const [z, p, dir] of [[z1, front, 1], [z0, back, -1]])
    for (const t of tris) {
      const [a, b, c] = t.map((i) => outline[i]);
      p.face(V(a[0], a[1], z), V(b[0], b[1], z), V(c[0], c[1], z), [a[0], -a[1]], [b[0], -b[1]], [c[0], -c[1]], V(0, 0, dir));
    }
  let u = 0;
  outline.forEach(([x, y], i) => {
    const [a, b] = outline[(i + 1) % outline.length];
    const len = Math.hypot(a - x, b - y), s = Math.sign(area);
    side.quad([V(x, y, z0), V(a, b, z0), V(a, b, z1), V(x, y, z1)],
      [[u, 0], [u + len, 0], [u + len, z1 - z0], [u, z1 - z0]], V((b - y) * s, -(a - x) * s, 0));
    u += len;
  });
}

// ring of n points round an axis
function ring(axis, at, ra, rb, n, turn = 0) {
  return Array.from({ length: n }, (_, i) => {
    const a = turn + (i / n) * Math.PI * 2, c = Math.cos(a) * ra, s = Math.sin(a) * rb;
    if (axis === "x") return V(at.x, at.y + c, at.z + s);
    if (axis === "y") return V(at.x + c, at.y, at.z + s);
    return V(at.x + c, at.y + s, at.z);
  });
}
const all = (n) => Array.from({ length: n }, (_, i) => i);
// chamfered rectangle in XZ
const slab = (cx, y, hx, hz, c = 0.3) => {
  const a = hx * c, b = hz * c;
  return [[hx, hz - b], [hx - a, hz], [-hx + a, hz], [-hx, hz - b], [-hx, -hz + b], [-hx + a, -hz], [hx - a, -hz], [hx, -hz + b]]
    .map(([x, z]) => V(cx + x, y, z));
};

// ---------- painting ----------
function dab(g, x, y, r, col, a) {
  g.globalAlpha = a; g.fillStyle = col;
  g.beginPath(); g.ellipse(x, y, r, r * rr(0.6, 1), rr(0, 3), 0, 7); g.fill();
}
function cloud(g, x, y, rx, ry, cols, n, a, size) {
  for (let i = 0; i < n; i++) {
    const t = rnd() * 6.283, d = Math.pow(rnd(), 0.7);
    dab(g, x + Math.cos(t) * d * rx, y + Math.sin(t) * d * ry, rr(size * 0.4, size), cols[(rnd() * cols.length) | 0], a * rr(0.6, 1.2));
  }
}
const RUST = ["#2e1a10", "#432616", "#59341d", "#4d2e1d", "#6a3d1f"];
function rust(g, x, y, r, s = 1) {
  cloud(g, x, y, r * 1.7, r * 1.4, ["#75512f", "#62432a"], 22, 0.15 * s, r * 0.55);
  cloud(g, x, y, r, r * 0.75, RUST, 34, 0.5 * s, r * 0.38);
  cloud(g, x, y, r * 0.5, r * 0.4, ["#2c150c", "#43210f"], 12, 0.6 * s, r * 0.3);
  cloud(g, x, y, r, r * 0.8, ["#99531f", "#ab6a2a", "#1d0f09"], 14, 0.65 * s, 1.5);
}
function run(g, x, y, len, w, a = 0.6) {
  const col = RUST[(rnd() * RUST.length) | 0];
  let dx = x;
  for (let t = 0; t < len; t += 1.5) {
    const f = t / len;
    g.globalAlpha = a * (1 - f) * rr(0.7, 1); g.fillStyle = col;
    g.fillRect(dx, y + t, Math.max(0.8, w * (1 - f * 0.7)), 2);
    dx += rr(-0.35, 0.35);
  }
}
// an irregular paint chip: pale lifted edge, then rust inside
function chip(g, x, y, r) {
  const n = 11, pts = all(n).map((i) => { const t = (i / n) * 6.283, d = r * rr(0.45, 1.35); return [x + Math.cos(t) * d * 1.2, y + Math.sin(t) * d * 0.8]; });
  const path = (k, ox, oy) => { g.beginPath(); pts.forEach(([a, b], i) => g[i ? "lineTo" : "moveTo"](x + (a - x) * k + ox, y + (b - y) * k + oy)); g.closePath(); };
  g.globalAlpha = 0.85; g.fillStyle = "#b9c2c2"; path(1.18, -0.6, -0.8); g.fill();
  g.globalAlpha = 0.95; g.fillStyle = RUST[1 + ((rnd() * 3) | 0)]; path(1, 0, 0); g.fill();
  cloud(g, x, y, r, r * 0.7, RUST, 12, 0.55, r * 0.35);
  cloud(g, x, y, r * 0.8, r * 0.6, ["#a85a1e", "#25120a"], 6, 0.8, 1.4);
}
function grain(g, w, h, cols, per = 0.055, a = 0.4) {
  const n = w * h * per;
  for (let i = 0; i < n; i++) {
    g.globalAlpha = a * rr(0.4, 1.2); g.fillStyle = cols[(rnd() * cols.length) | 0];
    const s = rr(1, 2.6); g.fillRect(rr(-3, w + 3), rr(-3, h + 3), s, s);
  }
}
function scratches(g, w, h, n, col, a, len = 16) {
  g.strokeStyle = col; g.lineCap = "round";
  for (let i = 0; i < n; i++) {
    const x = rr(0, w), y = h * (rnd() < 0.6 ? rr(0.5, 1) : rnd()), t = rr(-0.5, 0.5) + (rnd() < 0.2 ? 1.4 : 0), l = rr(3, len);
    g.globalAlpha = a * rr(0.4, 1); g.lineWidth = rr(0.6, 1.4);
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(t) * l, y + Math.sin(t) * l); g.stroke();
  }
}
function fill(g, w, h, top, bottom) {
  const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, top); gr.addColorStop(1, bottom);
  g.globalAlpha = 1; g.fillStyle = gr; g.fillRect(-6, -6, w + 12, h + 12);
}
function blotches(g, w, h, cols, n, a, size) {
  for (let i = 0; i < n; i++) cloud(g, rr(0, w), rr(0, h), size * rr(0.6, 1.8), size * rr(0.5, 1.2), [cols[(rnd() * cols.length) | 0]], 16, a, size * 0.55);
}
// broken band of wear along a line
function worn(g, x0, y0, x1, y1, r, bare = false) {
  const len = Math.hypot(x1 - x0, y1 - y0), n = Math.ceil(len / (r * 0.8));
  for (let i = 0; i <= n; i++) {
    const t = i / n + rr(-0.3, 0.3) / n, x = x0 + (x1 - x0) * t + rr(-1, 1), y = y0 + (y1 - y0) * t + rr(-1, 1);
    if (Math.sin(i * 0.7 + x0) + rr(-0.8, 0.8) < -0.55) continue;
    cloud(g, x, y, r * 1.6, r, RUST, 7, 0.6, r * 0.7);
    if (bare && rnd() < 0.5) cloud(g, x, y, r, r * 0.5, ["#aeb0ab", "#878983"], 4, 0.75, r * 0.45);
    if (rnd() < 0.25) dab(g, x, y, rr(1, 2), "#9c5a24", 0.7);
  }
}

const PAINT = {
  // grey-blue enamel on cast iron, side faces (v = 0 at the upper edge)
  enamel(g, w, h, o) {
    fill(g, w, h, "#6d879b", "#465a6a");
    blotches(g, w, h, ["#93a9b8", "#5b6f80", "#8698a2", "#4c5a60", "#7d8378"], w * h / 1400 + 4, 0.09, 24);
    grain(g, w, h, ["#a9bac4", "#3f4c56", "#8d8472", "#5a6e80"]);
    for (let x = 0; x < w; x += 7) cloud(g, x, h + rr(-3, 3), 11, h * 0.2, ["#383529", "#4a4232"], 7, 0.3, 6);
    worn(g, 0, 1, w, 1, o.lip || 3.2);
    worn(g, 0, h - 1, w, h - 1, o.foot || 5);
    for (let i = 0; i < w / 45 + 2; i++) rust(g, rr(0, w), h - rr(0, 6), rr(5, 13));
    for (let i = 0; i < w * h / 2600 + 2; i++) { const x = rr(0, w), y = rr(h * 0.1, h), r = rr(2.5, 7.5); chip(g, x, y, r); run(g, x, y + r * 0.6, rr(8, 40), rr(1.4, 3)); }
    for (let i = 0; i < w / 14; i++) run(g, rr(0, w), rr(0, 5), rr(h * 0.2, h * 0.95), rr(0.8, 2.4), 0.55);
    scratches(g, w, h, 30 + w * h / 700, "#c4d0d6", 0.65);
    scratches(g, w, h, 8 + w * h / 2500, "#3b2416", 0.6, 9);
  },
  // the flat top of the casting: dust, ringed with worn edge
  top(g, w, h, o) {
    fill(g, w, h, "#70879a", "#647b8f");
    blotches(g, w, h, ["#8fa0a8", "#4c6172", "#8a836d", "#3f463f"], 80, 0.13, 30);
    grain(g, w, h, ["#b4bfc2", "#414d56", "#a0957c", "#587088"], 0.07);
    for (let i = 0; i < 28; i++) { const x = rr(0, w), y = rr(0, h), r = rr(2.5, 7); chip(g, x, y, r); }
    for (let i = 0; i < 9; i++) rust(g, rr(0, w), rr(0, h), rr(5, 11), 0.8);
    for (const line of o.lines || []) for (let i = 0; i < line.length - 1; i++) {
      const [a, b] = line[i], [c, d] = line[i + 1];
      worn(g, o.X(a), o.Y(b), o.X(c), o.Y(d), 4.5, true);
    }
    for (const [a, b, r] of o.grime || []) {
      cloud(g, o.X(a), o.Y(b), r * o.k, r * o.k, ["#35332a", "#4c3d2a"], 90, 0.2, 9);
      for (let i = 0; i < 9; i++) rust(g, o.X(a) + rr(-r, r) * o.k * 0.8, o.Y(b) + rr(-r, r) * o.k * 0.8, rr(4, 9), 0.85);
    }
    blotches(g, w, h, ["#b3aa94"], 30, 0.07, 18);
    scratches(g, w, h, 190, "#c9d3d7", 0.6, 20);
    scratches(g, w, h, 40, "#3b2416", 0.55, 12);
  },
  // bare steel: dull, scratched, freckled
  steel(g, w, h, o) {
    fill(g, w, h, "#a6a69e", "#71716b");
    blotches(g, w, h, ["#bdbcb0", "#64655f", "#8d7a5c", "#5c5146"], w * h / 800 + 5, 0.11, 15);
    grain(g, w, h, ["#d2d1c6", "#46463f", "#8a5a30"], 0.07);
    worn(g, 0, h - 1, w, h - 1, o.r || 3.5);
    worn(g, 0, 1, w, 1, 2.2);
    for (let i = 0; i < w * h / 900 + 3; i++) rust(g, rr(0, w), rr(0, h), rr(1.6, o.big || 5));
    for (let i = 0; i < w / 14; i++) run(g, rr(0, w), rr(0, h * 0.5), rr(6, h * 0.8 + 6), rr(0.8, 2), 0.55);
    if (o.heavy) { // where damp sat longest: a brown haze and crowded rust
      blotches(g, w, h, ["#4f3b29", "#6a5136"], w * h / 450, 0.17, 11);
      for (let i = 0; i < w * h / 420; i++) rust(g, rr(0, w), rnd() < 0.5 ? rr(0, h * 0.25) : rr(0, h), rr(2.5, 7), 0.9);
    }
    scratches(g, w, h, 20 + w * h / 350, "#e2e1d6", 0.5, 11);
    scratches(g, w, h, 8 + w * h / 1500, "#3a342c", 0.55, 9);
  },
  // beam faces: steel with graduations, v = -y in metres
  beam(g, w, h, o) {
    fill(g, w, h, "#b4b2a6", "#807e74");
    blotches(g, w, h, ["#c6c3b2", "#77736a", "#96754c", "#655140"], 45, 0.13, 13);
    grain(g, w, h, ["#dcd9ca", "#48463e", "#8a5a30"], 0.08);
    g.globalAlpha = 0.9; g.fillStyle = g.strokeStyle = "#1d1b17";
    g.font = `bold ${Math.round(h * 0.46)}px sans-serif`; g.textAlign = "center"; g.textBaseline = "alphabetic";
    o.marks.forEach(([x, label]) => {
      const px = o.X(x);
      g.globalAlpha = 0.92; g.fillRect(px - 2.2, h * 0.28, 4.4, h * 0.26);
      g.fillText(label, px, h * 0.94);
      for (let k = 1; k < 5; k++) g.fillRect(px + (k * o.step * o.k) / 5 - 1, h * 0.3, 2.2, h * (k % 5 ? 0.14 : 0.24));
    });
    cloud(g, w / 2, h, w / 2, h * 0.18, RUST, w / 3, 0.25, 4);
    for (let i = 0; i < 24; i++) rust(g, rr(0, w), rnd() < 0.7 ? rr(h * 0.8, h) : rr(0, h * 0.2), rr(2.5, 6.5), 0.9);
    for (const x of [0, w]) rust(g, x, h * 0.6, 14);
    for (let i = 0; i < 30; i++) run(g, rr(0, w), rr(0, h * 0.5), rr(6, h * 0.6), rr(0.8, 2));
    if (o.ghost !== undefined) { // where the lost weight sat
      const x = o.X(o.ghost);
      g.globalAlpha = 0.9; g.fillStyle = "#d9d6c6"; g.fillRect(x - 38, 0, 76, h);
      grain(g, w, h, ["#8a877a"], 0.004);
      g.fillStyle = "#6a675c"; g.globalAlpha = 0.5; for (let dx = -24; dx <= 24; dx += 16) g.fillRect(x + dx, h * 0.3, 2.2, h * 0.2);
      for (const dx of [-41, 41]) { cloud(g, x + dx, h * 0.5, 5, h * 0.55, ["#1d100a", "#432616"], 46, 0.65, 4); run(g, x + dx, h * 0.6, h * 0.4, 3); }
    }
    scratches(g, w, h, 80, "#efeee4", 0.55, 14);
  },
  // tarnished pan, seen from above; o.c = pan centre in panel px
  pan(g, w, h, o) {
    const c = w / 2, R = o.R * o.k;
    fill(g, w, h, "#98968a", "#817e73");
    blotches(g, w, h, ["#bab7a8", "#5c5a52", "#856c41", "#56442f", "#6f7771"], 110, 0.14, 26);
    grain(g, w, h, ["#dddbce", "#4d4b43", "#8a6436"], 0.07);
    for (let r = R * 0.2; r < R * 0.86; r += rr(9, 17)) { // circular polishing and tide marks
      g.globalAlpha = rr(0.08, 0.2); g.strokeStyle = rnd() < 0.5 ? "#e3e0d0" : "#5d5141"; g.lineWidth = rr(0.8, 2);
      g.beginPath(); const a = rr(0, 6); g.arc(c + rr(-3, 3), c + rr(-3, 3), r, a, a + rr(1.5, 5.5)); g.stroke();
    }
    for (let i = 0; i < 220; i++) { const a = rr(0, 6.283), r = R * rr(0.82, 0.93); cloud(g, c + Math.cos(a) * r, c + Math.sin(a) * r, 7, 7, ["#4d4232", "#6b5434", "#3d3a30"], 4, 0.22, 4); }
    for (const [x, y, r] of [[-0.3, 0.22, 0.3], [0.38, -0.3, 0.2]]) { // dried residue rings
      for (let i = 0; i < 260; i++) { const a = rr(0, 6.283), d = R * r * rr(0.86, 1.06); dab(g, c + x * R + Math.cos(a) * d, c + y * R + Math.sin(a) * d * 0.8, rr(1.2, 3.4), "#6d4e2a", rr(0.15, 0.55)); }
      cloud(g, c + x * R, c + y * R, R * r * 0.8, R * r * 0.6, ["#94713f"], 60, 0.1, 9);
    }
    for (let i = 0; i < 46; i++) { const a = rr(0, 6.283), r = R * Math.sqrt(rnd()) * 0.98; rust(g, c + Math.cos(a) * r, c + Math.sin(a) * r, rr(1.5, 5), 0.85); }
    // the dent: shade and a creased glint
    const dx = c + Math.cos(o.dent) * R * 0.8, dy = c + Math.sin(o.dent) * R * 0.8;
    cloud(g, dx, dy, R * 0.2, R * 0.18, ["#3e3a30"], 70, 0.13, 11);
    g.strokeStyle = "#d8d6ca"; g.globalAlpha = 0.3; g.lineWidth = 1.6;
    g.beginPath(); g.arc(c + Math.cos(o.dent) * R * 1.06, c + Math.sin(o.dent) * R * 1.06, R * 0.45, o.dent + 2.45, o.dent + 3.85); g.stroke();
    for (let i = 0; i < 46; i++) { // bright worn rim, broken
      const a = (i / 46) * 6.283 + rr(-0.05, 0.05), r = R * 0.965;
      if (rnd() < 0.55) cloud(g, c + Math.cos(a) * r, c + Math.sin(a) * r, 8, 8, ["#dedcd0", "#c5c3b6"], 6, 0.4, 3);
      else rust(g, c + Math.cos(a) * r, c + Math.sin(a) * r, rr(3, 6), 0.8);
    }
    blotches(g, w, h, ["#a59a80"], 18, 0.1, 22);
    scratches(g, w, h, 170, "#eeede2", 0.5, 24);
    scratches(g, w, h, 70, "#46403a", 0.45, 14);
  },
  brass(g, w, h) {
    fill(g, w, h, "#8d7037", "#54421f");
    blotches(g, w, h, ["#a88a45", "#4f3a1e", "#6b4f24", "#3b2e1b"], w * h / 500 + 6, 0.16, 12);
    grain(g, w, h, ["#c9ac62", "#30230f", "#7a5526"], 0.08);
    for (let i = 0; i < w / 12; i++) cloud(g, rr(0, w), h * rr(0.6, 1), 8, 7, ["#4f7a63", "#6b9678", "#35584a"], 18, 0.4, 3.5);
    for (const x of [0.16, 0.84]) cloud(g, w * x, h / 2, 3, h / 2, ["#2f5243", "#5d8a6e"], h / 3, 0.4, 3);
    for (let i = 0; i < 12; i++) cloud(g, rr(0, w), h * rr(0, 0.45), 9, 3, ["#dcbd6c"], 7, 0.45, 2.4);
    for (let i = 0; i < 14; i++) run(g, rr(0, w), rr(0, h * 0.6), rr(6, 26), rr(0.8, 1.8), 0.45);
    scratches(g, w, h, 90, "#e6cd87", 0.55, 9);
    scratches(g, w, h, 30, "#2b1d0c", 0.6, 7);
  },
  // knob: brass with knurl
  knob(g, w, h) {
    PAINT.brass(g, w, h);
    for (let x = 0; x < w; x += 7) { g.globalAlpha = 0.6; g.fillStyle = "#24190a"; g.fillRect(x, 0, 2.5, h); g.globalAlpha = 0.35; g.fillStyle = "#d3b86f"; g.fillRect(x + 2.5, 0, 1.2, h); }
    cloud(g, w / 2, h, w / 2, h * 0.3, ["#3c5f4c", "#3a2a14"], 60, 0.3, 4);
  },
  // the zero scale on the post; v = -y in metres
  dial(g, w, h, o) {
    fill(g, w, h, "#d5ccab", "#a99c7a");
    blotches(g, w, h, ["#9b7a44", "#e5ddc2", "#76603c"], 14, 0.15, 9);
    grain(g, w, h, ["#f1ead2", "#5a4a30"], 0.09);
    g.fillStyle = "#1c1812";
    for (let i = -5; i <= 5; i++) {
      const y = o.Y(o.zero) + i * h * 0.075;
      g.globalAlpha = 0.95; g.fillRect(w * (i ? (i % 5 ? 0.5 : 0.36) : 0.05), y - (i ? 1 : 2.5), w, i ? 2 : 5);
    }
    g.font = `bold ${Math.round(w * 0.34)}px sans-serif`; g.textAlign = "center"; g.textBaseline = "middle";
    g.fillText("0", w * 0.25, o.Y(o.zero) - 13);
    for (let i = 0; i < 9; i++) rust(g, rnd() < 0.5 ? rr(0, 4) : rr(w - 4, w), rr(0, h), rr(3, 7));
    rust(g, w * 0.5, 2, 7); run(g, w * 0.55, 6, h * 0.45, 2.5); rust(g, w * 0.4, h, 10);
    scratches(g, w, h, 16, "#f3ecd6", 0.7, 9);
  },
  needle(g, w, h) {
    fill(g, w, h, "#3a3029", "#241d19");
    grain(g, w, h, ["#8a8378", "#0d0a08", "#8a5a30"], 0.14);
    for (let i = 0; i < 7; i++) rust(g, rr(0, w), rr(0, h), rr(2, 4), 0.8);
    worn(g, 0, 1, w, 1, 1.8, true); scratches(g, w, h, 20, "#c9c5b8", 0.6, 8);
  },
  plate(g, w, h) {
    fill(g, w, h, "#35342c", "#22211b");
    grain(g, w, h, ["#77735f", "#0f0e0b", "#7a5229"], 0.1);
    g.globalAlpha = 0.95; g.strokeStyle = g.fillStyle = "#cfc7a4"; g.lineWidth = 2; g.strokeRect(3, 3, w - 6, h - 6);
    g.textAlign = "center"; g.textBaseline = "middle";
    g.font = `bold ${Math.round(h * 0.36)}px serif`; g.fillText("HALDANE", w / 2, h * 0.33, w - 12);
    g.font = `bold ${Math.round(h * 0.24)}px sans-serif`; g.fillText("TRIPLE BEAM  610 g", w / 2, h * 0.7, w - 12);
    blotches(g, w, h, ["#6b6650", "#5a3a1e"], 8, 0.12, 8);
    for (const x of [5, w - 5]) { dab(g, x, h / 2, 4, "#8d7037", 1); run(g, x, h / 2 + 3, h * 0.4, 2); }
    rust(g, w * 0.93, h * 0.12, 9); rust(g, w * 0.06, h * 0.9, 8);
    scratches(g, w, h, 40, "#b9b39a", 0.6, 10);
  },
  rubber(g, w, h) {
    fill(g, w, h, "#4a4844", "#302e2b");
    grain(g, w, h, ["#77746c", "#171614", "#6e5b44"], 0.12);
    blotches(g, w, h, ["#77736a"], 6, 0.2, 7);
    scratches(g, w, h, 40, "#14120f", 0.9, 7);
  },
};

// shelf-pack the panels, paint them, and return the finished geometries
function finish({ panels }) {
  const PAD = 4;
  for (const p of panels) {
    const uv = p.tris.flatMap((t) => [t[3], t[4], t[5]]);
    p.u0 = Math.min(...uv.map((q) => q[0])); p.v0 = Math.min(...uv.map((q) => q[1]));
    p.uw = Math.max(...uv.map((q) => q[0])) - p.u0; p.vh = Math.max(...uv.map((q) => q[1])) - p.v0;
  }
  let scale = 1.25;
  for (;;) {
    for (const p of panels) {
      p.k = Math.min(p.density * scale, (SIZE - 2 * PAD) / p.uw);
      p.w = Math.max(8, Math.ceil(p.uw * p.k)); p.h = Math.max(8, Math.ceil(p.vh * p.k));
    }
    const shelves = [];
    let y = 0, ok = true;
    for (const p of [...panels].sort((a, b) => b.h - a.h || b.w - a.w)) {
      const W = p.w + 2 * PAD, H = p.h + 2 * PAD;
      let s = shelves.find((s) => s.x + W <= SIZE && H <= s.h);
      if (!s) { if (y + H > SIZE) { ok = false; break; } shelves.push((s = { x: 0, y, h: H })); y += H; }
      p.x = s.x + PAD; p.y = s.y + PAD; s.x += W;
    }
    if (ok) break;
    scale *= 0.97;
  }
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = SIZE;
  const g = canvas.getContext("2d");
  g.fillStyle = "#5e6a70"; g.fillRect(0, 0, SIZE, SIZE);
  for (const p of panels) {
    g.save(); g.translate(p.x, p.y);
    g.beginPath(); g.rect(-PAD, -PAD, p.w + 2 * PAD, p.h + 2 * PAD); g.clip();
    const o = { ...p.opts, k: p.k, X: (u) => (u - p.u0) * p.k, Y: (v) => (v - p.v0) * p.k };
    PAINT[p.kind](g, p.w, p.h, o);
    g.restore();
  }
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
  return { map, geometry(list) {
    const pos = [], uv = [];
    for (const p of list) for (const t of p.tris) for (let i = 0; i < 3; i++) {
      pos.push(t[i].x, t[i].y, t[i].z);
      const [u, v] = t[3 + i];
      uv.push((p.x + (u - p.u0) * p.k) / SIZE, 1 - (p.y + (v - p.v0) * p.k) / SIZE);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    return toCreasedNormals(geo, THREE.MathUtils.degToRad(38));
  } };
}

export default function make() {
  seed = 7;
  const B = builder();
  const enamel = [], metal = [];
  const P = (kind, density, opts, set = metal) => { const p = B.panel(kind, density, opts); set.push(p); return p; };
  const E = (kind, density, opts) => P(kind, density, opts, enamel);

  // the beam's swing about the knife edge: dropped to its lower stop
  const pivot = V(-0.08, 0.088, 0), tilt = -0.064;
  const swing = (v) => v.clone().sub(pivot).applyAxisAngle(V(0, 0, 1), tilt).add(pivot);
  const swung = (panels, fn) => {
    const from = panels.map((p) => p.tris.length);
    fn();
    panels.forEach((p, i) => { for (const t of p.tris.slice(from[i])) for (let j = 0; j < 3; j++) t[j] = swing(t[j]); });
  };

  // ---- cast base: one loft, wide under the pan, narrowing to the post ----
  const stations = [[-0.212, 0.034, 0.031], [-0.195, 0.064, 0.032], [-0.170, 0.079, 0.033], [-0.118, 0.079, 0.033], [-0.092, 0.062, 0.032],
    [-0.058, 0.036, 0.028], [0.010, 0.027, 0.025], [0.120, 0.027, 0.025], [0.180, 0.039, 0.029], [0.212, 0.039, 0.029], [0.220, 0.029, 0.027]];
  const Y0 = 0.006;
  const sections = stations.map(([x, w, t]) => [V(x, Y0, w - 0.003), V(x, t - 0.009, w), V(x, t, w - 0.010), V(x, t, -(w - 0.010)), V(x, t - 0.009, -w), V(x, Y0, -(w - 0.003))]);
  // side strips: v = 0 must be the upper edge, so build them by height
  const side = (set) => {
    for (const s of [1, -1]) {
      const wall = E("enamel", 2500, { foot: 5 });
      let along = 0;
      for (let i = 0; i < sections.length - 1; i++) {
        const a = sections[i], b = sections[i + 1], [j, k, l] = s > 0 ? [0, 1, 2] : [5, 4, 3];
        const next = along + Math.hypot(b[k].x - a[k].x, b[k].z - a[k].z);
        const h = (v) => 0.034 - v.y;
        wall.quad([a[j], b[j], b[k], a[k]], [[along, h(a[j])], [next, h(b[j])], [next, h(b[k])], [along, h(a[k])]], V(0, 0, s));
        wall.quad([a[k], b[k], b[l], a[l]], [[along, h(a[k])], [next, h(b[k])], [next, h(b[l]) - 0.004], [along, h(a[l]) - 0.004]], V(0, 0.5, s));
        along = next;
      }
    }
  };
  side();
  const outline = (s) => sections.map((r) => { const v = r[s > 0 ? 2 : 3]; return [v.x, v.z]; });
  const top = E("top", 2300, { lines: [outline(1), outline(-1)], grime: [[-0.08, 0, 0.034], [0.205, 0, 0.022], [-0.145, 0, 0.02]] });
  const bottom = E("enamel", 1000, {});
  for (let i = 0; i < sections.length - 1; i++) {
    const a = sections[i], b = sections[i + 1], xz = (v) => [v.x, v.z];
    top.quad([a[2], b[2], b[3], a[3]], [a[2], b[2], b[3], a[3]].map(xz), V(0, 1, 0));
    bottom.quad([a[0], b[0], b[5], a[5]], [a[0], b[0], b[5], a[5]].map(xz), V(0, -1, 0));
  }
  const ends = E("enamel", 2000, {});
  cap(sections[0], ends, V(-1, 0, 0), (v) => [v.z, 0.034 - v.y]);
  cap(sections.at(-1), ends, V(1, 0, 0), (v) => [0.1 - v.z, 0.034 - v.y]);

  // three perished rubber feet
  const rubber = E("rubber", 2000, {});
  for (const [x, z, r] of [[-0.180, 0.052, 0.010], [-0.180, -0.052, 0.010], [0.203, 0, 0.011]]) {
    const a = ring("y", V(x, 0, z), r * 0.85, r * 0.85, 5), b = ring("y", V(x, Y0 + 0.001, z), r, r, 5);
    loft([a, b], [{ panel: rubber, edges: all(5) }]);
    cap(a, rubber, V(0, -1, 0), (v) => [v.x - x, v.z - z]);
  }

  // ---- fulcrum column and its two ears, flaring out of the base ----
  const column = E("enamel", 2600, { foot: 6 });
  const upright = (rings, panel) => {
    let around = 0;
    for (let j = 0; j < 8; j++) {
      const k = (j + 1) % 8;
      for (let i = 0; i < rings.length - 1; i++) {
        const q = [rings[i][j], rings[i][k], rings[i + 1][k], rings[i + 1][j]];
        const len = rings[0][j].distanceTo(rings[0][k]);
        const out = q[0].clone().add(q[1]).add(q[2]).add(q[3]).multiplyScalar(0.25).sub(centre(rings[i]).add(centre(rings[i + 1])).multiplyScalar(0.5)).setY(0);
        panel.quad(q, [[around, 0.14 - q[0].y], [around + len, 0.14 - q[1].y], [around + len, 0.14 - q[2].y], [around, 0.14 - q[3].y]], out);
      }
      around += rings[0][j].distanceTo(rings[0][k]);
    }
  };
  const colRings = [slab(-0.08, 0.030, 0.026, 0.046), slab(-0.08, 0.042, 0.016, 0.042), slab(-0.08, 0.057, 0.0145, 0.041)];
  upright(colRings, column);
  cap(colRings[2], top, V(0, 1, 0), (v) => [v.x, v.z]);
  const ears = E("enamel", 2600, { foot: 3, lip: 4 });
  for (const z of [0.0355, -0.0355]) {
    const r = [slab(-0.08, 0.056, 0.0145, 0.0055), slab(-0.08, 0.097, 0.008, 0.0048)];
    r.forEach((q) => q.forEach((v) => (v.z += z)));
    upright(r, ears);
    cap(r[1], ears, V(0, 1, 0), (v) => [v.x + 0.09, v.z - z + 0.01]);
  }
  // knife edge pin
  const pin = P("brass", 3200, {});
  const p0 = ring("z", V(-0.08, 0.088, -0.046), 0.0052, 0.0052, 6), p1 = ring("z", V(-0.08, 0.088, 0.046), 0.0052, 0.0052, 6);
  loft([p0, p1], [{ panel: pin, edges: all(6) }]);
  cap(p0, pin, V(0, 0, -1), (v) => [v.x + 0.085, v.y - 0.08]);
  cap(p1, pin, V(0, 0, 1), (v) => [v.x + 0.085, v.y - 0.08]);

  // ---- post with its zero scale and stops ----
  const post = E("enamel", 2600, { foot: 6, lip: 4 });
  const postRings = [slab(0.206, 0.028, 0.0140, 0.026), slab(0.206, 0.042, 0.0115, 0.012), slab(0.206, 0.126, 0.0105, 0.0105), slab(0.206, 0.135, 0.0075, 0.007)];
  upright(postRings, post);
  cap(postRings[3], top, V(0, 1, 0), (v) => [v.x, v.z]);
  const zero = 0.096;
  const dial = E("dial", 5200, { zero: -zero });
  const dq = [V(0.197, 0.058, 0.0128), V(0.216, 0.058, 0.0128), V(0.216, 0.124, 0.0128), V(0.197, 0.124, 0.0128)];
  dial.quad(dq, dq.map((v) => [v.x, -v.y]), V(0, 0, 1));
  const stops = P("brass", 3000, {});
  for (const y of [0.0713, 0.119]) {
    const a = ring("z", V(0.1975, y, 0.010), 0.0035, 0.0035, 6), b = ring("z", V(0.1975, y, 0.023), 0.0035, 0.0035, 6);
    loft([a, b], [{ panel: stops, edges: all(6) }]);
    cap(b, stops, V(0, 0, 1), (v) => [v.x - 0.19, v.y - y]);
  }

  // ---- the swinging part ----
  const carry = E("enamel", 2500, { foot: 5, lip: 4 }), carrySide = E("enamel", 2300, { foot: 4, lip: 4 });
  swung([carry, carrySide], () => {
    extrude([[-0.160, 0.079], [-0.150, 0.071], [-0.064, 0.071], [-0.046, 0.077], [-0.046, 0.094], [-0.100, 0.097], [-0.160, 0.091]], -0.027, 0.027, carry, carry, carrySide);
  });
  // the two sloped crossbars that hold the three beams
  const bars = P("steel", 2700, { big: 9, r: 6, heavy: true });
  swung([bars], () => {
    for (const [xa, xb] of [[-0.052, -0.038], [0.172, 0.185]]) {
      const sec = (x) => [V(x, 0.0735, 0.027), V(x, 0.0865, 0.027), V(x, 0.119, -0.027), V(x, 0.106, -0.027)];
      const a = sec(xa), b = sec(xb);
      let v = 0;
      for (let j = 0; j < 4; j++) {
        const k = (j + 1) % 4, w = a[j].distanceTo(a[k]);
        const mid = a[j].clone().add(a[k]).multiplyScalar(0.5).sub(centre(a));
        bars.quad([a[j], b[j], b[k], a[k]], [[xa, v], [xb, v], [xb, v + w], [xa, v + w]], mid);
        v += w;
      }
      cap(a, bars, V(-1, 0, 0), (p) => [xa + 0.1 + p.z, 0.2 - p.y]);
      cap(b, bars, V(1, 0, 0), (p) => [xa + 0.17 + p.z, 0.2 - p.y]);
    }
  });
  // three notched beams, stepped up from front to back
  const edge = P("steel", 2300, { big: 4, r: 2.5 });
  const beams = [[0.022, 0.080, ["0", "1", "2", "3", "4", "5", "6", "7"], 0.098], [0, 0.096, ["0", "100", "", "300", "", "500", "", ""]], [-0.022, 0.112, ["0", "10", "20", "30", "40", "50", "60", "70"]]];
  const x0 = -0.040, x1 = 0.174, first = -0.022, step = 0.0235;
  beams.forEach(([z, y, labels, ghost]) => {
    const marks = labels.map((t, i) => [first + i * step, t]);
    const face = P("beam", 4300, { marks, step, ghost });
    const back = P("steel", 2200, { big: 6 });
    const o = [[x0, y - 0.0068], [x1, y - 0.0068], [x1, y + 0.0068]];
    for (let i = 7; i >= 0; i--) { const x = first + i * step; o.push([x, y + 0.0018], [x, y + 0.0068]); }
    o.push([x0, y + 0.0068]);
    swung([face, back, edge], () => extrude(o, z - 0.0036, z + 0.0036, face, back, edge));
  });
  // big 100 g weight, brass, on the middle beam
  const big = P("brass", 3400, {});
  swung([big], () => {
    const at = (x, r) => ring("x", V(x, 0.0925, 0), r, r * 0.86, 8, Math.PI / 8);
    const rs = [at(0.036, 0.014), at(0.040, 0.0205), at(0.069, 0.0205), at(0.073, 0.014)];
    loft(rs, [{ panel: big, edges: all(8) }]);
    cap(rs[0], big, V(-1, 0, 0), (v) => [v.z - 0.05, v.y - 0.07]);
    cap(rs[3], big, V(1, 0, 0), (v) => [v.z + 0.09, v.y - 0.07]);
  });
  // 10 g weight on the back beam, slid well out
  const small = P("brass", 3400, {}), smallSide = P("brass", 3000, {});
  swung([small, smallSide], () => {
    extrude([[0.118, 0.101], [0.127, 0.0955], [0.136, 0.101], [0.136, 0.124], [0.131, 0.129], [0.123, 0.129], [0.118, 0.124]], -0.030, -0.014, small, small, smallSide);
  });
  // pointer
  const needle = P("needle", 3600, {}), needleSide = P("needle", 2600, {});
  swung([needle, needleSide], () => extrude([[0.180, 0.090], [0.215, 0.096], [0.180, 0.102]], 0.0165, 0.0195, needle, needle, needleSide));
  // zero-adjust thumbwheel
  const knob = P("knob", 3000, {}), knobEnd = P("brass", 3000, {});
  swung([knob, knobEnd], () => {
    const a = ring("x", V(-0.174, 0.085, 0), 0.0125, 0.0125, 8), b = ring("x", V(-0.164, 0.085, 0), 0.0125, 0.0125, 8);
    loft([a, b], [{ panel: knob, edges: all(8) }]);
    cap(a, knobEnd, V(-1, 0, 0), (v) => [v.z, v.y]);
    cap(b, knobEnd, V(1, 0, 0), (v) => [v.z + 0.03, v.y]);
  });

  // ---- pan stem, spider and dented pan (stays level) ----
  const PX = -0.145, DENT = 2.25;
  const stem = P("steel", 2600, { big: 7 });
  loft([ring("y", V(PX, 0.089, 0), 0.0095, 0.0095, 6), ring("y", V(PX, 0.153, 0), 0.0065, 0.0065, 6)], [{ panel: stem, edges: all(6) }]);
  const spider = P("steel", 2300, { big: 6 });
  for (const a of [Math.PI / 4, -Math.PI / 4]) {
    const c = Math.cos(a), s = Math.sin(a), L = 0.056, W = 0.0065;
    const r = [0.1500, 0.1556].map((y) => [[L, W], [-L, W], [-L, -W], [L, -W]].map(([x, z]) => V(PX + x * c - z * s, y + (a > 0 ? 0 : 0.0002), x * s + z * c)));
    let v = 0;
    for (let j = 0; j < 4; j++) {
      const k = (j + 1) % 4, len = r[0][j].distanceTo(r[0][k]);
      spider.quad([r[0][j], r[0][k], r[1][k], r[1][j]], [[v, 0], [v + len, 0], [v + len, 0.006], [v, 0.006]], r[0][j].clone().add(r[0][k]).multiplyScalar(0.5).sub(V(PX, 0.15, 0)).setY(0));
      v += len;
    }
    spider.quad(r[0], r[0].map((p) => [p.x, p.z + 0.2]), V(0, -1, 0));
  }
  const panTop = P("pan", 3100, { R: 0.0745, dent: DENT }), under = P("steel", 1500, { big: 8 }), lip = P("steel", 2600, { big: 6, r: 4 });
  const N = 18;
  const profile = [[0, 0.1605], [0.042, 0.1603], [0.0645, 0.1612], [0.0728, 0.1700], [0.0752, 0.1672], [0.064, 0.1552], [0, 0.1548]];
  const pr = profile.map(([r, y]) => all(N).map((i) => {
    const a = (i / N) * Math.PI * 2;
    const d = Math.atan2(Math.sin(a - DENT), Math.cos(a - DENT)), f = Math.max(0, 1 - Math.abs(d) / 0.9);
    const edge = Math.min(1, Math.max(0, (r - 0.03) / 0.04));
    const rr_ = r - 0.015 * f * edge * edge;
    return V(PX + Math.cos(a) * rr_, y - 0.022 * f * edge * edge, Math.sin(a) * rr_);
  }));
  const plan = (v) => [v.x - PX, v.z];
  for (let b = 0; b < profile.length - 1; b++) {
    for (let i = 0; i < N; i++) {
      const j = (i + 1) % N, q = [pr[b][i], pr[b + 1][i], pr[b + 1][j], pr[b][j]];
      const a = ((i + 0.5) / N) * Math.PI * 2, radial = V(Math.cos(a), 0, Math.sin(a));
      if (b < 3) panTop.quad(q, q.map(plan), V(0, 1, 0).addScaledVector(radial, b === 2 ? -0.5 : 0));
      else if (b === 3) {
        const w = 0.0752 * (Math.PI * 2 / N);
        lip.quad(q, [[i * w, 0], [i * w, 0.004], [(i + 1) * w, 0.004], [(i + 1) * w, 0]], radial);
      } else under.quad(q, q.map(plan), V(0, -1, 0).addScaledVector(radial, b === 4 ? 0.4 : 0));
    }
  }
  // maker's plate on the front of the base
  const tag = E("plate", 4200, {});
  const tq = [V(-0.170, 0.0085, 0.0797), V(-0.119, 0.0085, 0.0797), V(-0.119, 0.0245, 0.0806), V(-0.170, 0.0245, 0.0806)];
  tag.quad(tq, tq.map((v) => [v.x, -v.y]), V(0, 0, 1));

  const done = finish(B);

  const group = new THREE.Group();
  group.name = "lab scale";
  const add = (name, panels, roughness, metalness) => {
    const mesh = new THREE.Mesh(done.geometry(panels), new THREE.MeshStandardMaterial({ map: done.map, roughness, metalness }));
    mesh.name = name;
    group.add(mesh);
  };
  add("casting", enamel, 0.62, 0.12);
  add("metalwork", metal, 0.46, 0.45);
  return group;
}
