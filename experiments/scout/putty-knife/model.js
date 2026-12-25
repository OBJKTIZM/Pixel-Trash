import * as THREE from "three";
import { toCreasedNormals } from "three/addons/utils/BufferGeometryUtils.js";

// Putty knife, junk. Built in millimetres: +X is the blade end, Y up, +Z the near side.

const S = 512;
const mm = 0.001;

// handle rings: x, half width, half thickness, how deep the split runs here
const RINGS = [
  [-105, 10, 9, 0.75],
  [-101, 14.5, 12.5, 0.95],
  [-84, 17.5, 14, 1.0],
  [-55, 14, 11.5, 0.6],
  [-28, 14.5, 10.2, 0],
  [2, 17, 9.4, 0],
  [10, 14.5, 7.2, 0],
];
const SIDES = 12;

// ---------- uv helpers ----------
const uv = (px, py) => [px / S, 1 - py / S];
const handleU = (x) => ((x + 105) / 115) * 510 + 1;
const KU = 510 / 115; // handle px per mm, along
const KV = 2.4; // and round: py follows real distance from the top centre line, so grain runs straight
const bladeU = (x) => 3 + ((x - 10) / 95) * 250;
const bladeV = (z) => 356 + z * 2.6;

// ---------- handle section ----------
// 12 sides, flat on top and bottom; v[k] is the mm round from the top centre, + towards +Z
function section([x, w, h, split]) {
  const pts = [];
  for (let k = 0; k < SIDES; k++) {
    const a = (k / SIDES) * Math.PI * 2;
    const c = Math.cos(a), s = Math.sin(a);
    let z = w * Math.sign(c) * Math.pow(Math.abs(c), 0.8);
    let y = h * Math.sign(s) * Math.min(1, Math.pow(Math.abs(s), 0.8) / 0.89);
    // the sliver gone from the near top edge
    const cut = { 0: [0.74, 0.0], 1: [0.56, 0.26], 2: [0.45, 0.84] }[k];
    if (cut && split > 0) {
      z += (w * cut[0] - z) * split;
      y += (h * cut[1] - y) * split;
    }
    pts.push(new THREE.Vector3(x, y, z));
  }
  const d = (i, j) => pts[i % SIDES].distanceTo(pts[j % SIDES]);
  const v = [];
  v[3] = 0;
  for (let k = 2; k >= -3; k--) v[(k + SIDES) % SIDES] = v[(k + 1 + SIDES) % SIDES] + d((k + SIDES) % SIDES, (k + 1 + SIDES) % SIDES);
  for (let k = 4; k <= 9; k++) v[k] = v[k - 1] - d(k - 1, k);
  const under = v[9]; // the underside as reached from the -Z side
  v[9] = v[(9 + SIDES) % SIDES];
  return { x, pts, v, under, over: v[3] - under };
}
const SECTIONS = () => RINGS.map(section);
const pyOf = (v) => 128 + v * KV;

// ---------- noise ----------
function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function hash(x, y, s) {
  let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(s, 1442695041);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
function noise(x, y, s) {
  const xi = Math.floor(x), yi = Math.floor(y);
  let fx = x - xi, fy = y - yi;
  fx = fx * fx * (3 - 2 * fx);
  fy = fy * fy * (3 - 2 * fy);
  const a = hash(xi, yi, s), b = hash(xi + 1, yi, s), c = hash(xi, yi + 1, s), d = hash(xi + 1, yi + 1, s);
  return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
}

// ---------- paint ----------
function dab(g, x, y, rx, ry, color, alpha) {
  g.save();
  g.translate(x, y);
  g.scale(rx, ry);
  const gr = g.createRadialGradient(0, 0, 0, 0, 0, 1);
  gr.addColorStop(0, `rgba(${color},${alpha})`);
  gr.addColorStop(0.55, `rgba(${color},${alpha * 0.7})`);
  gr.addColorStop(1, `rgba(${color},0)`);
  g.fillStyle = gr;
  g.beginPath();
  g.arc(0, 0, 1, 0, Math.PI * 2);
  g.fill();
  g.restore();
}

function paintWood(g) {
  const r = rng(11);
  const secs = SECTIONS();
  g.save();
  g.beginPath();
  g.rect(0, 0, S, 256);
  g.clip();
  g.fillStyle = "#746b5f";
  g.fillRect(0, 0, S, 256);
  // slow unevenness
  for (let i = 0; i < 60; i++) {
    dab(g, r() * S, r() * 256, 30 + r() * 60, 8 + r() * 18, r() < 0.5 ? "62,55,47" : "134,126,113", 0.11);
  }
  // fine straight grain along the length
  const grain = (x0, x1, y0, y1, count, strength) => {
    for (let i = 0; i < count; i++) {
      const len = 60 + r() * 170;
      const x = x0 + r() * (x1 - x0 + len) - len, y = y0 + r() * (y1 - y0);
      const c = r() < 0.6 ? "54,46,37" : "150,141,126";
      const gr = g.createLinearGradient(x, 0, x + len, 0);
      const a = (0.1 + r() * 0.14) * strength;
      gr.addColorStop(0, `rgba(${c},0)`);
      gr.addColorStop(0.25, `rgba(${c},${a})`);
      gr.addColorStop(0.75, `rgba(${c},${a})`);
      gr.addColorStop(1, `rgba(${c},0)`);
      g.fillStyle = gr;
      g.fillRect(x, y, len, 1);
    }
  };
  grain(0, S, 0, 256, 700, 1);
  // old hand grease where it was held: one soft dark film
  for (let i = 0; i < 280; i++) {
    const x = handleU(-48) + (r() + r() + r() - 1.5) * 88;
    dab(g, x, r() * 256, 16 + r() * 24, 9 + r() * 16, "40,33,26", 0.085);
  }
  // dry, paler ends
  for (let i = 0; i < 90; i++) {
    const x = i % 2 ? handleU(-103) + r() * 36 - 10 : handleU(6) + r() * 30 - 16;
    dab(g, x, r() * 256, 12 + r() * 22, 6 + r() * 14, "150,142,128", 0.08);
  }

  // a line across the rings at a given distance round
  const run = (list, at) => list.map((c) => [handleU(c.x), pyOf(at(c))]);
  const line = (points, width, style) => {
    g.strokeStyle = style;
    g.lineWidth = width;
    g.beginPath();
    points.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
    g.stroke();
  };
  // the tang between the two halves, on both sides
  for (const k of [0, 6]) {
    const pts = run(secs, (c) => c.v[k]);
    line(pts, 5, "rgba(46,39,31,0.32)");
    line(pts, 2.6, "#625e56");
  }

  // the split: barely paler, the grain carried through
  const torn = secs.slice(0, 5);
  const lip = run(torn, (c) => c.v[c.x < -28 ? 2 : 0]);
  const foot = run(torn, (c) => c.v[0]);
  g.save();
  g.beginPath();
  [...lip, ...foot.reverse()].forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
  g.closePath();
  g.clip();
  g.fillStyle = "#7d7465";
  g.fillRect(0, 0, S, 256);
  grain(0, handleU(-28), 128, 220, 130, 1.5);
  g.restore();
  line(lip, 1.6, "rgba(40,32,24,0.5)");

  // round on the wood: the same size in mm both ways
  const disc = (x, y, rad, color) => {
    g.fillStyle = color;
    g.beginPath();
    g.ellipse(handleU(x), y, rad * KU, rad * KV, 0, 0, Math.PI * 2);
    g.fill();
  };
  // where a mark sits: once on top, and on the underside as two halves of the unwrap
  const places = (x) => {
    const i = secs.findIndex((c) => c.x > x);
    const a = secs[i - 1], b = secs[i], t = (x - a.x) / (b.x - a.x);
    return [128, pyOf(a.under + (b.under - a.under) * t), pyOf(a.under + a.over + (b.under + b.over - a.under - a.over) * t)];
  };
  // two rivets
  for (const x of [-64, -16]) {
    for (const y of places(x)) {
      dab(g, handleU(x), y, 7 * KU, 7 * KV, "40,30,22", 0.35);
      disc(x, y, 4.4, "#3d362e");
      disc(x, y, 3.5, "#6c6861");
      dab(g, handleU(x), y, 2.4 * KU, 2.4 * KV, "136,132,123", 0.6);
    }
  }
  // hanging hole, right through
  for (const y of places(-90)) {
    disc(-90, y, 5.1, "#8a8070");
    disc(-90, y, 4.1, "#2b241d");
  }
  g.restore();
}

// how much dried filler lies at a point of the upper face, 0 to 1
function filler(x, z) {
  const a = x - 81, b = z + 14;
  const tail = noise(b / 4.5, a / 30, 31); // tongues drawn back along the stroke
  const d = Math.hypot(a / (a < 0 ? 12 + tail * 9 : 12.5), b / 17) +
    (noise(x / 7, z / 7, 32) - 0.5) * 0.24 + (noise(x / 2.2, z / 2.2, 36) - 0.5) * 0.07;
  const t = Math.min(1, Math.max(0, (d - 0.93) / 0.12));
  const e = Math.min(1, Math.max(0, (x + (noise(z / 5, 1.5, 37) - 0.5) * 2.5 - 92.5) / 1.5));
  return (1 - t * t * (3 - 2 * t)) * (1 - e);
}

// per-pixel steel, filler and rust for one blade face
function paintBladeFace(g, ox, top) {
  const w = 256, h = 200, y0 = 256;
  const img = g.createImageData(w, h);
  const mix = (c, d, t) => {
    for (let k = 0; k < 3; k++) c[k] += (d[k] - c[k]) * t;
  };
  const sm = (a, b, t) => {
    t = Math.min(1, Math.max(0, (t - a) / (b - a))); // a > b fades the other way
    return t * t * (3 - 2 * t);
  };
  for (let j = 0; j < h; j++) {
    for (let i = 0; i < w; i++) {
      const x = 10 + ((i - 3) / 250) * 95; // mm
      const z = (y0 + j - 356) / 2.6;
      const c = [106, 104, 99];
      const slow = noise(x / 17, z / 13, 3) - 0.5;
      const fine = noise(i / 1.6, j / 1.6, 7) - 0.5;
      const brush = noise(i / 22, j / 1.3, 9) - 0.5; // grinding lines along the blade
      const k = 1 + slow * 0.16 + fine * 0.09 + brush * 0.07;
      c[0] *= k; c[1] *= k; c[2] *= k;
      // the working edge rubbed smooth and a little paler
      mix(c, [138, 135, 127], sm(84, 104, x + (noise(z / 9, x / 30, 5) - 0.5) * 9) * 0.75);
      // brown rust film at the neck, one ragged band fading over bare steel
      const rn = (noise(x / 7, z / 7, 21) - 0.5) * 15 + (noise(x / 2.4, z / 2.4, 22) - 0.5) * 7;
      const rust = 1 - sm(27, 49, x + rn);
      if (rust > 0) {
        const tone = noise(x / 4, z / 4, 23);
        const rc = [84 + tone * 22, 64 + tone * 14, 50 + tone * 9];
        if (noise(i / 1.8, j / 1.8, 24) > 0.72) { rc[0] *= 0.84; rc[1] *= 0.84; rc[2] *= 0.84; }
        mix(c, rc, Math.min(1, rust * 1.05) * (0.76 + noise(x / 3, z / 3, 25) * 0.18));
      }
      // dried filler: one soft-edged patch, stopped 10 mm short of the front edge
      if (top) {
        const body = filler(x, z);
        const lower = filler(x - 1.6, z - 1.6), upper = filler(x + 1.2, z + 1.2);
        // thin darker line along its foot, and a soft shadow on the near side
        const halo = filler(x + 0.9, z) + filler(x - 0.9, z) + filler(x, z + 0.9) + filler(x, z - 0.9);
        mix(c, [66, 62, 55], Math.min(1, halo * 0.6) * (1 - body) * 0.5);
        mix(c, [62, 58, 52], lower * (1 - body) * 0.35);
        if (body > 0) {
          const t = (noise(x / 6, z / 6, 34) - 0.5) * 12 + (noise(x / 14, z / 1.7, 35) - 0.5) * 12 + fine * 8;
          const fc = [180 + t, 177 + t, 167 + t];
          mix(fc, [128, 124, 114], Math.max(0, body - upper) * 0.6); // near slope in shade
          mix(fc, [198, 196, 187], Math.max(0, body - lower) * 0.5); // far slope lit
          mix(c, fc, body);
        }
      }
      const off = (x - 105) * 0.62 + (z - 19.5) * 0.785; // mm past the fold line
      if (x > 82) {
        mix(c, [150, 146, 136], Math.max(0, 1 - Math.abs(off - 1.5) / 3) * 0.4);
      }
      const p = (j * w + i) * 4;
      img.data[p] = c[0];
      img.data[p + 1] = c[1];
      img.data[p + 2] = c[2];
      img.data[p + 3] = 255;
    }
  }
  g.putImageData(img, ox, y0);
}

function paintStamp(g) {
  // stamped into the steel: dark letters with a thin lit lower lip
  g.textAlign = "center";
  g.textBaseline = "middle";
  const u = bladeU(60), v = bladeV(8);
  const write = (text, x, y, size) => {
    g.font = `bold ${size}px Arial, Helvetica, sans-serif`;
    if ("letterSpacing" in g) g.letterSpacing = "1px";
    g.fillStyle = "rgba(186,182,170,0.6)";
    g.fillText(text, x + 0.8, y + 1.1);
    g.fillStyle = "rgba(40,36,30,0.82)";
    g.fillText(text, x, y);
  };
  write("TEMPERED", u, v - 7, 13);
  write("No 75", u, v + 9, 13);
}

function paintSmall(g) {
  const r = rng(5);
  // blade rim strip: rusty at the neck, paler toward the working edge
  const gr = g.createLinearGradient(bladeU(10), 0, bladeU(105), 0);
  gr.addColorStop(0, "#64493a");
  gr.addColorStop(0.24, "#6a5142");
  gr.addColorStop(0.44, "#75726c");
  gr.addColorStop(1, "#8d8a82");
  g.fillStyle = gr;
  g.fillRect(0, 458, 262, 20);
  // end grain caps: butt at 288..344, neck end at 352..408
  for (const ox of [288, 352]) {
    g.save();
    g.beginPath();
    g.rect(ox - 4, 456, 64, 56);
    g.clip();
    g.fillStyle = ox === 288 ? "#746b5e" : "#584f44";
    g.fillRect(ox - 4, 456, 64, 56);
    g.strokeStyle = "rgba(56,48,38,0.25)";
    g.lineWidth = 1.2;
    for (let i = 1; i < 7; i++) {
      g.beginPath();
      g.arc(ox + 20, 530, 30 + i * 8 + r() * 3, 0, 7);
      g.stroke();
    }
    for (let i = 0; i < 24; i++) dab(g, ox + r() * 56, 456 + r() * 56, 8, 8, "50,38,28", 0.14);
    g.fillStyle = "rgba(38,30,22,0.65)";
    g.fillRect(ox - 4, 479, 64, 10);
    g.fillStyle = "#5e5a53";
    g.fillRect(ox - 4, 481, 64, 6);
    g.restore();
  }
}

function makeTexture() {
  const cv = document.createElement("canvas");
  cv.width = cv.height = S;
  const g = cv.getContext("2d");
  g.fillStyle = "#6d6b67";
  g.fillRect(0, 0, S, S);
  paintBladeFace(g, 0, true);
  paintBladeFace(g, 256, false);
  paintStamp(g);
  paintSmall(g);
  paintWood(g);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

// ---------- geometry ----------
function builder() {
  const pos = [], tex = [];
  return {
    tri(a, b, c, ta, tb, tc, hint) {
      if (hint) {
        const n = new THREE.Vector3().subVectors(b, a).cross(new THREE.Vector3().subVectors(c, a));
        if (n.dot(hint) < 0) [b, c, tb, tc] = [c, b, tc, tb];
      }
      for (const p of [a, b, c]) pos.push(p.x * mm, p.y * mm, p.z * mm);
      tex.push(...ta, ...tb, ...tc);
    },
    geometry() {
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute("uv", new THREE.Float32BufferAttribute(tex, 2));
      g.computeVertexNormals();
      return g;
    },
  };
}

function handleGeometry() {
  const b = builder();
  const secs = SECTIONS();
  const rings = secs.map((c) => c.pts);
  for (let i = 0; i < rings.length - 1; i++) {
    for (let k = 0; k < SIDES; k++) {
      const k2 = (k + 1) % SIDES;
      const P = secs[i], Q = secs[i + 1];
      // the unwrap's seam runs underneath
      const vk = (c, j, other) => (j === 9 && other === 8 ? c.under : c.v[j]);
      const u0 = handleU(P.x), u1 = handleU(Q.x);
      const A = rings[i][k], B = rings[i + 1][k], C = rings[i + 1][k2], D = rings[i][k2];
      const ta = uv(u0, pyOf(vk(P, k, k2))), tb = uv(u1, pyOf(vk(Q, k, k2)));
      const tc = uv(u1, pyOf(vk(Q, k2, k))), td = uv(u0, pyOf(vk(P, k2, k)));
      b.tri(A, B, C, ta, tb, tc);
      b.tri(A, C, D, ta, tc, td);
    }
  }
  const cap = (i, ox, flip) => {
    const ring = rings[i];
    const t = (p) => uv(ox + 28 + p.z * 1.6, 484 - p.y * 1.6);
    for (let j = 1; j < SIDES - 1; j++) {
      let A = ring[1], B = ring[(1 + j) % SIDES], C = ring[(2 + j) % SIDES];
      if (flip) [B, C] = [C, B];
      b.tri(A, B, C, t(A), t(B), t(C));
    }
  };
  cap(0, 288, false);
  cap(rings.length - 1, 352, true);
  return toCreasedNormals(b.geometry(), THREE.MathUtils.degToRad(48));
}

function bladeGeometry() {
  const b = builder();
  // about 14 mm of the near front corner, curled up 6 mm in two steps
  const P1 = [105, 19.5];
  const n = [0.62, 0.785]; // across the fold lines, towards the corner
  const STEP = 7;
  const phi = [14, 37].map(THREE.MathUtils.degToRad);
  const drop = (x) => Math.max(0, x - 28) * 0.06; // a slight set in the springy blade

  // one outline point [x, z, half thickness, bend level], top (side = 1) or bottom (side = -1)
  const vert = ([x, z, ht, level], side) => {
    let px = x, pz = z, y = side * ht;
    if (level !== undefined) {
      const s = (x - P1[0]) * n[0] + (z - P1[1]) * n[1];
      const before = level === 0 ? 0 : phi[level - 1];
      const after = level < 2 ? phi[level] : phi[1];
      const mid = (before + after) / 2, t = y / Math.cos((after - before) / 2);
      let along = 0, up = 0;
      for (let i = 0; i < level; i++) {
        const len = i ? s - STEP : STEP;
        along += len * Math.cos(phi[i]);
        up += len * Math.sin(phi[i]);
      }
      const shift = along - t * Math.sin(mid) - s;
      px += n[0] * shift;
      pz += n[1] * shift;
      y = up + t * Math.cos(mid);
    }
    return new THREE.Vector3(px, y - drop(x), pz);
  };
  const UP = new THREE.Vector3(0, 1, 0), DOWN = new THREE.Vector3(0, -1, 0);
  const face = (p, q, r) => {
    for (const [side, ox, hint] of [[1, 0, UP], [-1, 256, DOWN]]) {
      const t = (v) => uv(ox + bladeU(v[0]), bladeV(v[1]));
      b.tri(vert(p, side), vert(q, side), vert(r, side), t(p), t(q), t(r), hint);
    }
  };
  const rim = (p, q, out) => {
    const a = vert(p, 1), c = vert(q, 1), e = vert(q, -1), f = vert(p, -1);
    const hint = new THREE.Vector3(out[0], 0, out[1]);
    const ta = uv(bladeU(p[0]), 461), tc = uv(bladeU(q[0]), 461), te = uv(bladeU(q[0]), 475), tf = uv(bladeU(p[0]), 475);
    b.tri(a, c, e, ta, tc, te, hint);
    b.tri(a, e, f, ta, te, tf, hint);
  };

  // neck to shoulders: x, half width, half thickness
  const st = [[10, 12, 2.2], [28, 9, 1.9], [41, 17, 1.2], [60, 28, 0.8]];
  for (let i = 0; i < st.length - 1; i++) {
    const [x0, w0, h0] = st[i], [x1, w1, h1] = st[i + 1];
    const a = [x0, -w0, h0], c = [x1, -w1, h1], e = [x1, w1, h1], f = [x0, w0, h0];
    face(a, c, e);
    face(a, e, f);
    rim(a, c, [0, -1]);
    rim(f, e, [0, 1]);
  }
  const A = [60, -28, 0.8], B = [105, -37.5, 0.7], D = [60, 28, 0.8];
  // fold lines: F on the front edge, G on the side edge
  const F0 = [105, 19.5, 0.7, 0], G0 = [87, 28 + (27 / 45) * 9.5, 0.7, 0];
  const F1 = [105, 19.5 + STEP / n[1], 0.7, 1], G1 = [95.9, 28 + (35.9 / 45) * 9.5, 0.7, 1];
  const C = [105, 37.5, 0.7, 2];
  face(A, B, F0);
  face(A, F0, G0);
  face(A, G0, D);
  face(F0, F1, G1);
  face(F0, G1, G0);
  face(F1, C, G1);
  rim(A, B, [0, -1]);
  rim(B, F0, [1, 0]);
  rim(F0, F1, [1, 0]);
  rim(F1, C, [1, 0]);
  rim(C, G1, [0, 1]);
  rim(G1, G0, [0, 1]);
  rim(G0, D, [0, 1]);
  return toCreasedNormals(b.geometry(), THREE.MathUtils.degToRad(30));
}

export default function make() {
  const map = makeTexture();
  const wood = new THREE.MeshStandardMaterial({ map, roughness: 0.82, metalness: 0 });
  const steel = new THREE.MeshStandardMaterial({ map, roughness: 0.62, metalness: 0.4 });
  const handle = handleGeometry();
  const blade = bladeGeometry();

  // settle: tip nose-down until the handle's swell and the blade's edge both touch
  const low = (geo, a) => {
    const p = geo.attributes.position;
    let m = Infinity;
    for (let i = 0; i < p.count; i++) m = Math.min(m, p.getY(i) * Math.cos(a) - p.getX(i) * Math.sin(a));
    return m;
  };
  let lo = 0, hi = 0.25;
  for (let i = 0; i < 40; i++) {
    const a = (lo + hi) / 2;
    if (low(blade, a) > low(handle, a)) lo = a;
    else hi = a;
  }
  for (const g of [handle, blade]) {
    g.rotateZ(-lo);
    g.rotateY(THREE.MathUtils.degToRad(-15));
  }
  const box = new THREE.Box3();
  for (const g of [handle, blade]) {
    g.computeBoundingBox();
    box.union(g.boundingBox);
  }
  const c = box.getCenter(new THREE.Vector3());
  for (const g of [handle, blade]) g.translate(-c.x, -box.min.y, -c.z);

  const group = new THREE.Group();
  group.name = "putty knife";
  const h = new THREE.Mesh(handle, wood);
  h.name = "handle";
  const bl = new THREE.Mesh(blade, steel);
  bl.name = "blade";
  group.add(h, bl);
  return group;
}
