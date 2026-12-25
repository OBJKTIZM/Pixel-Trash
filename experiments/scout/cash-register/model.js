import * as THREE from "three";

// Junk electronic shop cash register: 400 x 420 x 330 mm, drawer forced open 120 mm.
// Every face lives on an "island" of one 1024 px canvas, painted in code.

const SIZE = 1024;
const PAD = 3;
const OPEN = 0.12;
const SHIFT = -OPEN / 2; // origin under the middle of the whole thing, drawer out

const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const X = V3(1, 0, 0), Y = V3(0, 1, 0), Z = V3(0, 0, 1);
const neg = (v) => v.clone().negate();

// ---------- noise ----------
function hash(x, y, s) {
  let h = (x * 374761393 + y * 668265263 + s * 1442695041) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
function vnoise(x, y, s = 0) {
  const xi = Math.floor(x), yi = Math.floor(y);
  let fx = x - xi, fy = y - yi;
  fx = fx * fx * (3 - 2 * fx);
  fy = fy * fy * (3 - 2 * fy);
  const a = hash(xi, yi, s), b = hash(xi + 1, yi, s), c = hash(xi, yi + 1, s), d = hash(xi + 1, yi + 1, s);
  return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
}
const fbm = (x, y, s = 0) => vnoise(x, y, s) * 0.55 + vnoise(x * 2.3, y * 2.3, s + 1) * 0.3 + vnoise(x * 5.1, y * 5.1, s + 2) * 0.15;
const smooth = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const hex = (h) => [(h >> 16) & 255, (h >> 8) & 255, h & 255];
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const css = (h, a = 1) => `rgba(${hex(h).join(",")},${a})`;

// ---------- islands ----------
function makeIslands() {
  const list = [];
  const add = (name, O, U, Vd, W, H, density, paint) => {
    const isl = { name, O, U, V: Vd.clone().normalize(), W, H, density, paint };
    list.push(isl);
    return isl;
  };
  return { list, add };
}

function pack(list) {
  for (let k = 1.15; k > 0.3; k -= 0.01) {
    for (const i of list) {
      i.s = i.density * k;
      i.pw = Math.max(4, Math.ceil(i.W * i.s));
      i.ph = Math.max(4, Math.ceil(i.H * i.s));
    }
    // skyline packer, tallest first
    const sky = new Int32Array(SIZE);
    let ok = true;
    for (const i of [...list].sort((a, b) => b.ph - a.ph || b.pw - a.pw)) {
      const w = i.pw + PAD * 2, h = i.ph + PAD * 2;
      let best = null;
      for (let x = 0; x + w <= SIZE; x += 2) {
        let y = 0;
        for (let q = x; q < x + w; q++) if (sky[q] > y) y = sky[q];
        if (y + h <= SIZE && (!best || y < best.y)) best = { x, y };
      }
      if (!best) { ok = false; break; }
      i.px = best.x + PAD;
      i.py = best.y + PAD;
      sky.fill(best.y + h, best.x, best.x + w);
    }
    if (ok) return;
  }
  throw new Error("atlas does not fit");
}

// per-pixel pass over one island (with its padding); fn(u, v, rgb) -> rgb, u v in metres
function pixels(ctx, isl, fn) {
  const x0 = isl.px - PAD, y0 = isl.py - PAD, w = isl.pw + PAD * 2, h = isl.ph + PAD * 2;
  const img = ctx.getImageData(x0, y0, w, h);
  const d = img.data;
  for (let j = 0; j < h; j++) {
    for (let i = 0; i < w; i++) {
      const u = Math.min(isl.W, Math.max(0, (i - PAD + 0.5) / isl.s));
      const v = Math.min(isl.H, Math.max(0, (j - PAD + 0.5) / isl.s));
      const o = (j * w + i) * 4;
      const c = fn(u, v, [d[o], d[o + 1], d[o + 2]], x0 + i, y0 + j);
      d[o] = c[0]; d[o + 1] = c[1]; d[o + 2] = c[2]; d[o + 3] = 255;
    }
  }
  ctx.putImageData(img, x0, y0);
}

// base colour with fine grain and slow unevenness
function base(ctx, isl, colour, { grain = 0.045, mottle = 0.075, seed = 1 } = {}) {
  const c = hex(colour);
  pixels(ctx, isl, (u, v, _, gx, gy) => {
    const g = 1 + (vnoise(gx / 1.7, gy / 1.7, seed) - 0.5) * grain * 1.7
      + (fbm(u * 22, v * 22, seed + 7) - 0.5) * mottle * 1.6;
    const warm = (fbm(u * 11, v * 11, seed + 17) - 0.5) * 5;
    return [c[0] * g + warm, c[1] * g, c[2] * g - warm];
  });
}

// soft patch of colour, ragged, centred at (cu,cv) with radii (ru,rv) in metres
function stain(ctx, isl, cu, cv, ru, rv, colour, alpha, seed = 3) {
  const c = hex(colour);
  pixels(ctx, isl, (u, v, p) => {
    const d = Math.hypot((u - cu) / ru, (v - cv) / rv) + (fbm(u * 90, v * 90, seed) - 0.5) * 1.1;
    const a = alpha * (1 - smooth(0.25, 1.15, d)) * (0.65 + 0.7 * fbm(u * 200, v * 200, seed + 4));
    return a > 0.003 ? mix(p, c, Math.min(1, a)) : p;
  });
}

// one continuous ragged rust band along an edge, with soft runs below it
function rust(ctx, isl, edge, depth, { seed = 11, runs = 0, from = 0, to = 1 } = {}) {
  const dark = hex(0x3b261a), mid = hex(0x6b442a), light = hex(0x83603f), stainC = hex(0x6a4c35);
  pixels(ctx, isl, (u, v, p) => {
    const d = edge === "top" ? v : edge === "bottom" ? isl.H - v : edge === "left" ? u : isl.W - u;
    const along = edge === "top" || edge === "bottom" ? u : v;
    const len = edge === "top" || edge === "bottom" ? isl.W : isl.H;
    const t = along / len;
    const ends = smooth(from - 0.04, from + 0.06, t) * (1 - smooth(to - 0.06, to + 0.04, t));
    if (ends <= 0) return p;
    const reach = depth * ends * (0.25 + 2.1 * Math.pow(fbm(along * 38, seed * 0.37, seed), 1.7));
    const rag = d + (fbm(u * 260, v * 260, seed + 2) - 0.5) * depth * 1.1;
    let c = p;
    if (runs && edge === "top") {
      const streak = smooth(0.55, 0.8, fbm(u * 95, v * 5, seed + 9));
      const a = 0.55 * streak * (1 - smooth(reach * 0.6, reach + runs, v)) * ends;
      c = mix(c, stainC, a);
    }
    const halo = 0.4 * (1 - smooth(reach * 0.7, reach * 2.2 + 0.003, rag)) * ends;
    if (halo > 0) c = mix(c, stainC, halo);
    const a = 1 - smooth(reach * 0.55, reach * 1.1 + 0.0008, rag);
    if (a > 0) {
      const n = fbm(u * 150, v * 150, seed + 5);
      let r = n < 0.5 ? mix(dark, mid, smooth(0.25, 0.5, n)) : mix(mid, light, smooth(0.5, 0.78, n));
      if (vnoise(u * 700, v * 700, seed + 6) > 0.76) r = mix(r, dark, 0.45);
      c = mix(c, r, a * 0.95);
    }
    return c;
  });
}

// ---------- canvas drawing helpers (in island metres) ----------
function inIsland(ctx, isl, fn) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(isl.px, isl.py, isl.pw, isl.ph);
  ctx.clip();
  ctx.translate(isl.px, isl.py);
  ctx.scale(isl.s, isl.s);
  fn(ctx);
  ctx.restore();
}
function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}
function text(ctx, s, x, y, size, colour, { align = "center", bold = true, spacing = 0 } = {}) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size / 100, size / 100);
  ctx.font = `${bold ? "700 " : ""}100px Helvetica, Arial, sans-serif`;
  ctx.letterSpacing = `${spacing}px`;
  ctx.textAlign = align;
  ctx.textBaseline = "middle";
  ctx.fillStyle = colour;
  ctx.fillText(s, 0, 0);
  ctx.restore();
}
// a raised key: shadow below, light edge above
function key(ctx, x, y, w, h, colour, label, ink = 0x2c2620, size = 0.0095) {
  const r = 0.0028;
  ctx.fillStyle = css(0x2a2018, 0.75);
  rr(ctx, x - 0.0012, y - 0.0004, w + 0.0024, h + 0.0034, r + 0.001);
  ctx.fill();
  ctx.fillStyle = css(colour);
  rr(ctx, x, y, w, h, r);
  ctx.fill();
  ctx.fillStyle = "rgba(255,250,235,0.42)";
  rr(ctx, x + 0.0012, y + 0.0006, w - 0.0024, 0.0017, 0.0008);
  ctx.fill();
  ctx.fillStyle = "rgba(40,28,18,0.35)";
  rr(ctx, x + 0.001, y + h - 0.0026, w - 0.002, 0.002, 0.001);
  ctx.fill();
  if (label) text(ctx, label, x + w / 2, y + h / 2 + 0.0003, size, css(ink, 0.9));
}
function groove(ctx, x, y, w, h) {
  ctx.fillStyle = "rgba(48,38,26,0.6)";
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = "rgba(255,248,228,0.4)";
  ctx.fillRect(x, y + h, w, Math.min(h * 0.6, 0.0014));
}

// ---------- mesh building ----------
class Mesh {
  constructor() { this.pos = []; this.nor = []; this.uv = []; this.ref = []; this.groups = []; }
  tri(p, n, isl, loc) {
    for (let k = 0; k < 3; k++) {
      this.pos.push(p[k].x, p[k].y, p[k].z);
      this.nor.push(n[k].x, n[k].y, n[k].z);
      this.ref.push([isl, loc[k][0], loc[k][1]]);
    }
  }
  // planar polygon, wound to face `out`; `fit` stretches a swatch island over a quad
  face(pts, out, isl, { normals = null, fit = false, at = pts } = {}) {
    const n = new THREE.Vector3();
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i], b = pts[(i + 1) % pts.length];
      n.x += (a.y - b.y) * (a.z + b.z);
      n.y += (a.z - b.z) * (a.x + b.x);
      n.z += (a.x - b.x) * (a.y + b.y);
    }
    n.normalize();
    let loc = fit
      ? pts.map((_, i) => [[0, 0], [isl.W, 0], [isl.W, isl.H], [0, isl.H]][i % 4])
      : at.map((p) => {
          const d = p.clone().sub(isl.O);
          return [d.dot(isl.U), d.dot(isl.V)];
        });
    let P = pts.slice(), N = normals ? normals.slice() : pts.map(() => n);
    const flip = n.dot(out) < 0;
    if (flip) {
      P.reverse(); loc.reverse(); N.reverse();
      if (!normals) N = N.map(() => neg(n));
    }
    // triangulate in the plane of the polygon
    const nn = flip ? neg(n) : n;
    const e1 = (Math.abs(nn.y) < 0.9 ? Y : X).clone().cross(nn).normalize();
    const e2 = nn.clone().cross(e1);
    const flat = P.map((p) => new THREE.Vector2(p.dot(e1), p.dot(e2)));
    for (const t of THREE.ShapeUtils.triangulateShape(flat, [])) {
      let [a, b, c] = t;
      if (P[b].clone().sub(P[a]).cross(P[c].clone().sub(P[a])).dot(nn) < 0) [b, c] = [c, b];
      this.tri([P[a], P[b], P[c]], [N[a], N[b], N[c]], isl, [loc[a], loc[b], loc[c]]);
    }
  }
  // flat ring between an outer outline and a hole, both in the same plane
  holed(outer, hole, out, isl) {
    const proj = (p) => {
      const d = p.clone().sub(isl.O);
      return new THREE.Vector2(d.dot(isl.U), d.dot(isl.V));
    };
    const all = outer.concat(hole);
    const tris = THREE.ShapeUtils.triangulateShape(outer.map(proj), [hole.map(proj)]);
    for (const [a, b, c] of tris) this.face([all[a], all[b], all[c]], out, isl);
  }
  geometry() {
    for (const [isl, u, v] of this.ref) {
      this.uv.push((isl.px + u * isl.s) / SIZE, 1 - (isl.py + v * isl.s) / SIZE);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(this.nor, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(this.uv, 2));
    g.translate(0, 0, SHIFT);
    g.computeBoundingBox();
    return g;
  }
}

export default function make() {
  const { list, add } = makeIslands();

  const BEIGE_TOP = 0xaca38e, BEIGE_SIDE = 0xa9a494, BROWN = 0x4c3b2f, KEYPLATE = 0x8f8977;
  const KEY = 0xc6bfaa, RED = 0x8c4a40, BLUE = 0x4d5e73;

  // ===== keyboard slope frame =====
  const P2z = 0.176, P2y = 0.136, P3z = 0.005, P3y = 0.196;
  const L = Math.hypot(P2z - P3z, P3y - P2y);
  const up = V3(0, (P3y - P2y) / L, (P3z - P2z) / L); // up the slope
  const nrm = V3(0, -up.z, up.y);
  const S = (x, s, h = 0) => V3(x, P2y, P2z).addScaledVector(up, s).addScaledVector(nrm, h);

  // ===================== islands and paint =====================
  const iSlope = add("slope", S(-0.19, L), X, neg(up), 0.38, L, 900, (c, i) => {
    base(c, i, BEIGE_TOP, { seed: 2 });
    stain(c, i, 0.36, 0.01, 0.1, 0.05, 0x968660, 0.22, 31);
    stain(c, i, 0.2, L - 0.004, 0.24, 0.012, 0x6b6050, 0.35, 33);
  });
  const iRiser = add("riser", V3(-0.19, 0.212, 0), X, neg(Y), 0.38, 0.018, 900, (c, i) => {
    base(c, i, BEIGE_TOP, { seed: 3 });
    pixels(c, i, (u, v, p) => mix(p, hex(0x5f5444), 0.55 * smooth(0.008, 0.017, v + (fbm(u * 90, v * 90, 4) - 0.5) * 0.006)));
  });
  const SWx = 0.128, SWz = -0.052;
  const iDeck = add("deck", V3(-0.19, 0.21, -0.202), X, Z, 0.38, 0.196, 1100, (c, i) => {
    base(c, i, BEIGE_TOP, { seed: 4 });
    const at = (x, z) => [x + 0.19, z + 0.202];
    // slow yellowing, strongest toward the window side (back right)
    pixels(c, i, (u, v, p) => mix(p, hex(0x9d8d68), 0.28 * smooth(0.35, 0.8, fbm(u * 8, v * 8, 41) + u * 0.5 - v * 0.6)));
    inIsland(c, i, () => {
      // printer well under the clear cover
      let [x, y] = at(-0.166, -0.17);
      c.fillStyle = css(0x2b241d);
      rr(c, x, y, 0.126, 0.128, 0.006); c.fill();
      c.fillStyle = css(0x171310);
      rr(c, x + 0.008, y + 0.007, 0.11, 0.08, 0.004); c.fill();
      c.fillStyle = "rgba(255,245,220,0.35)";
      c.fillRect(x + 0.004, y + 0.128, 0.118, 0.0016);
      // vents behind the display
      for (let k = 0; k < 6; k++) { [x, y] = at(0.11, -0.188 + k * 0.011); groove(c, x, y, 0.062, 0.0036); }
      // mode switch scale
      const [sx, sy] = at(SWx, SWz);
      const dial = [["OFF", -1.25], ["REG", -0.42], ["X", 0.42], ["Z", 1.25]];
      for (const [t, a] of dial) {
        text(c, t, sx + Math.sin(a) * 0.033, sy - Math.cos(a) * 0.03, 0.0095, css(0x3a3228, 0.9));
      }
      [x, y] = at(-0.162, -0.02);
      text(c, "RECEIPT", x, y, 0.0085, css(0x3a3228, 0.8), { align: "left", spacing: 12 });
      // cover seam
      [x, y] = at(-0.183, -0.1835);
      groove(c, x, y, 0.27, 0.0017);
    });
    stain(c, i, 0.01, 0.01, 0.07, 0.05, 0x8d8a80, 0.45, 43);
    stain(c, i, 0.2, 0.004, 0.2, 0.016, 0x8d8a80, 0.4, 45);
    stain(c, i, 0.318, 0.15, 0.026, 0.022, 0x5c4d39, 0.45, 47);
  });
  const iBodyFront = add("bodyFront", V3(-0.19, 0.137, 0.186), X, neg(Y), 0.38, 0.032, 1500, (c, i) => {
    base(c, i, BEIGE_SIDE, { seed: 5 });
    inIsland(c, i, () => {
      text(c, "OSTREL", 0.02, 0.0196, 0.0125, css(0x473d31, 0.88), { align: "left", spacing: 16 });
      text(c, "ER-240", 0.36, 0.0196, 0.009, css(0x473d31, 0.7), { align: "right" });
    });
    stain(c, i, 0.375, 0.03, 0.05, 0.016, 0x675a47, 0.45, 51);
  });
  const sidePaint = (seed, warm) => (c, i) => {
    base(c, i, BEIGE_SIDE, { seed });
    if (warm) pixels(c, i, (u, v, p) => mix(p, hex(0xa39575), 0.4 * (1 - smooth(0.0, 0.085, v + (fbm(u * 14, v * 14, 9) - 0.5) * 0.05))));
    inIsland(c, i, () => {
      groove(c, 0, i.H - 0.022, i.W, 0.0018); // case split
      for (let k = 0; k < 7; k++) groove(c, (warm ? 0.05 : 0.25) + k * 0.011, 0.038, 0.0036, 0.033);
    });
    stain(c, i, i.W / 2, i.H, i.W * 0.62, 0.012, 0x62584a, 0.4, seed + 3);
  };
  const iSideR = add("sideR", V3(0.19, 0.21, 0.186), neg(Z), neg(Y), 0.388, 0.105, 900, sidePaint(6, true));
  const iSideL = add("sideL", V3(-0.19, 0.21, -0.202), Z, neg(Y), 0.388, 0.105, 900, sidePaint(8, false));
  const iBack = add("back", V3(0.19, 0.21, -0.202), neg(X), neg(Y), 0.38, 0.105, 700, (c, i) => {
    base(c, i, BEIGE_SIDE, { seed: 10 });
    inIsland(c, i, () => {
      groove(c, 0, i.H - 0.022, i.W, 0.002);
      c.fillStyle = css(0x292119); rr(c, 0.04, 0.045, 0.07, 0.028, 0.004); c.fill();
      for (let k = 0; k < 4; k++) { c.fillStyle = css(0x6d6658); c.fillRect(0.048 + k * 0.015, 0.052, 0.009, 0.014); }
      c.fillStyle = css(0x8f897a); c.fillRect(0.23, 0.034, 0.09, 0.042);
      for (let k = 0; k < 4; k++) { c.fillStyle = css(0x46403a, 0.8); c.fillRect(0.238, 0.043 + k * 0.008, 0.074 - (k % 2) * 0.02, 0.0028); }
    });
    stain(c, i, 0.19, 0.105, 0.24, 0.014, 0x5d5346, 0.45, 53);
  });

  // ---- drawer shell ----
  const iShellR = add("shellR", V3(0.2, 0.105, 0.198), neg(Z), neg(Y), 0.408, 0.105, 900, (c, i) => {
    base(c, i, BROWN, { seed: 12, mottle: 0.12 });
    inIsland(c, i, () => { groove(c, 0.018, 0.018, 0.372, 0.0016); });
    rust(c, i, "bottom", 0.0085, { seed: 13 });
    rust(c, i, "left", 0.0045, { seed: 14, from: 0.0, to: 0.8 });
  });
  const iShellL = add("shellL", V3(-0.2, 0.105, -0.21), Z, neg(Y), 0.408, 0.105, 800, (c, i) => {
    base(c, i, BROWN, { seed: 15, mottle: 0.12 });
    inIsland(c, i, () => { groove(c, 0.018, 0.018, 0.372, 0.0016); });
    rust(c, i, "bottom", 0.0075, { seed: 16 });
  });
  const iShellB = add("shellB", V3(0.2, 0.105, -0.21), neg(X), neg(Y), 0.4, 0.105, 500, (c, i) => {
    base(c, i, BROWN, { seed: 17, mottle: 0.12 });
    rust(c, i, "bottom", 0.007, { seed: 18 });
  });
  const iShellTop = add("shellTop", V3(-0.2, 0.105, -0.21), X, Z, 0.4, 0.408, 420, (c, i) => {
    base(c, i, 0x54433a, { seed: 19, mottle: 0.1 });
    rust(c, i, "bottom", 0.006, { seed: 20 });
    stain(c, i, 0.2, 0.01, 0.22, 0.03, 0x8a857a, 0.35, 55);
  });
  const iBottom = add("bottom", V3(-0.2, 0, 0.198), X, neg(Z), 0.4, 0.408, 220, (c, i) => {
    base(c, i, 0x42342a, { seed: 21 });
    inIsland(c, i, () => {
      for (const [x, y] of [[0.035, 0.035], [0.365, 0.035], [0.035, 0.373], [0.365, 0.373]]) {
        c.fillStyle = css(0x1c1815); c.beginPath(); c.arc(x, y, 0.017, 0, 7); c.fill();
      }
    });
    rust(c, i, "top", 0.012, { seed: 22 });
    rust(c, i, "bottom", 0.012, { seed: 23 });
  });
  const iFrame = add("frame", V3(-0.2, 0.105, 0.198), X, neg(Y), 0.4, 0.105, 700, (c, i) => {
    base(c, i, BROWN, { seed: 24 });
    rust(c, i, "bottom", 0.006, { seed: 25 });
    rust(c, i, "top", 0.0035, { seed: 26 });
  });
  const iDark = add("dark", V3(0, 0, 0), X, Y, 0.03, 0.03, 500, (c, i) => base(c, i, 0x1d1712, { seed: 27 }));

  // ---- drawer ----
  const zf = 0.21 + OPEN, zb = zf - 0.012;
  const iFront = add("front", V3(-0.2, 0.097, zf), X, neg(Y), 0.4, 0.093, 1500, (c, i) => {
    base(c, i, BROWN, { seed: 28, mottle: 0.13 });
    inIsland(c, i, () => {
      // pressed panel line
      c.lineWidth = 0.0022; c.strokeStyle = "rgba(20,12,6,0.55)";
      rr(c, 0.016, 0.018, 0.368, 0.058, 0.008); c.stroke();
      c.lineWidth = 0.0012; c.strokeStyle = "rgba(220,190,160,0.22)";
      rr(c, 0.016, 0.0198, 0.368, 0.058, 0.008); c.stroke();
      // scuffed ring around the lock
      c.fillStyle = css(0x2a211a, 0.6); c.beginPath(); c.arc(0.2, 0.048, 0.019, 0, 7); c.fill();
      // pry gouges under the bent lip: bare, dull steel
      c.lineCap = "round";
      for (const [x, y, dx, dy, w] of [[0.209, 0.003, 0.013, 0.021, 0.003], [0.217, 0.005, 0.004, 0.012, 0.0016]]) {
        const g = c.createLinearGradient(x, y, x + dx, y + dy);
        g.addColorStop(0, css(0xa59b8c, 0.95)); g.addColorStop(1, css(0xa59b8c, 0));
        c.strokeStyle = g; c.lineWidth = w;
        c.beginPath(); c.moveTo(x, y); c.lineTo(x + dx, y + dy); c.stroke();
      }
    });
    stain(c, i, 0.215, 0.006, 0.05, 0.012, 0x8d8272, 0.4, 57);
    rust(c, i, "bottom", 0.0095, { seed: 29 });
    rust(c, i, "top", 0.0055, { seed: 30, runs: 0.04 });
    rust(c, i, "left", 0.005, { seed: 34 });
  });
  const iLip = add("lip", V3(-0.2, 0.097, zb), X, Z, 0.4, 0.012, 1300, (c, i) => {
    base(c, i, 0x5a473a, { seed: 35 });
    rust(c, i, "bottom", 0.004, { seed: 36 });
    stain(c, i, 0.216, 0.006, 0.035, 0.012, 0x968b7a, 0.5, 59);
  });
  const iInner = add("inner", V3(0.2, 0.097, zb), neg(X), neg(Y), 0.4, 0.093, 450, (c, i) => {
    base(c, i, 0x46372c, { seed: 37 });
    rust(c, i, "top", 0.004, { seed: 38 });
  });
  const iWall = add("wall", V3(0, 0, 0), X, Y, 0.13, 0.072, 650, (c, i) => {
    base(c, i, 0x4a3a2e, { seed: 39 });
    rust(c, i, "top", 0.0055, { seed: 40, runs: 0.022 });
  });
  const iEnd = add("end", V3(0, 0.1, zf + 0.004), neg(Z), neg(Y), 0.02, 0.096, 600, (c, i) => {
    base(c, i, BROWN, { seed: 41 });
    rust(c, i, "bottom", 0.008, { seed: 43 });
    rust(c, i, "top", 0.006, { seed: 45 });
  });
  const CUPW = (0.364 - 6 * 0.006) / 5;
  const iTray = add("tray", V3(-0.182, 0.074, 0.182), X, Z, 0.364, 0.136, 800, (c, i) => {
    base(c, i, 0x625044, { seed: 42 });
    inIsland(c, i, () => {
      for (let k = 0; k < 4; k++) groove(c, 0.072 + k * 0.073, 0.0, 0.003, 0.033);
      for (let k = 0; k < 5; k++) {
        const x = 0.006 + k * (CUPW + 0.006);
        c.lineWidth = 0.0028; c.strokeStyle = css(0xa08d7a, 0.75);
        c.strokeRect(x - 0.0012, 0.0388, CUPW + 0.0024, 0.0884);
      }
    });
    stain(c, i, 0.182, 0.134, 0.22, 0.012, 0x1f1813, 0.5, 61);
  });
  const cupPaint = (colour, shade, seed) => (c, i) => {
    base(c, i, colour, { seed });
    pixels(c, i, (u, v, p) => mix(p, hex(0x1c1510), shade * smooth(0.2, 1, v / i.H)));
  };
  const iCupWall = add("cupWall", V3(0, 0, 0), X, Y, 0.06, 0.03, 700, cupPaint(0x54433a, 0.6, 44));
  const iCupFloor = add("cupFloor", V3(0, 0, 0), X, Y, 0.05, 0.066, 700, (c, i) => {
    base(c, i, 0x41342b, { seed: 46 });
    stain(c, i, 0.025, 0.05, 0.03, 0.022, 0x80776a, 0.5, 63);
  });
  const iLock = add("lock", V3(-0.015, 0.05 + 0.015, 0), X, neg(Y), 0.03, 0.03, 1900, (c, i) => {
    base(c, i, 0x8c8a82, { seed: 48, mottle: 0.2 });
    inIsland(c, i, () => {
      c.fillStyle = css(0x4a453e, 0.8); c.beginPath(); c.arc(0.015, 0.015, 0.0085, 0, 7); c.fill();
      c.fillStyle = css(0x9a968c); c.beginPath(); c.arc(0.015, 0.0145, 0.0068, 0, 7); c.fill();
      c.save(); c.translate(0.015, 0.0148); c.rotate(0.7);
      c.fillStyle = css(0x17120e); c.fillRect(-0.0014, -0.006, 0.0028, 0.012);
      c.restore();
    });
    stain(c, i, 0.006, 0.024, 0.014, 0.012, 0x6b442a, 0.7, 65);
  });
  const iSteel = add("steel", V3(0, 0, 0), X, Y, 0.04, 0.01, 900, (c, i) => {
    base(c, i, 0x77736a, { seed: 50, mottle: 0.2 });
    stain(c, i, 0.01, 0.008, 0.02, 0.008, 0x66462f, 0.7, 67);
  });

  // ---- key blocks ----
  const LB = { x0: -0.17, x1: -0.042, s0: 0.014, s1: 0.162 };
  const RB = { x0: -0.028, x1: 0.17, s0: 0.01, s1: 0.168 };
  const H = 0.011;
  // the broken outline, as distances in from the right and up from the front
  const BREAK = [[0.05, 0], [0.033, 0.013], [0.036, 0.03], [0.017, 0.035], [0, 0.056]];
  const blockIsland = (name, B, paint) =>
    add(name, S(B.x0, B.s1, H), X, neg(up), B.x1 - B.x0, B.s1 - B.s0, 1900, paint);
  const iLeft = blockIsland("leftKeys", LB, (c, i) => {
    base(c, i, KEYPLATE, { seed: 52 });
    inIsland(c, i, () => {
      const names = ["DEPT 1", "DEPT 2", "DEPT 3", "DEPT 4", "DEPT 5", "DEPT 6", "DEPT 7", "DEPT 8", "PLU", "%", "VOID", "RF"];
      for (let r = 0; r < 4; r++)
        for (let k = 0; k < 3; k++) {
          const t = names[r * 3 + k];
          const col = r === 3 ? RED : k === 0 && r < 3 ? BLUE : KEY;
          const red = r === 3 && k < 2;
          key(c, 0.009 + k * 0.038, 0.009 + r * 0.0338, 0.034, 0.027,
            r === 3 ? (red ? KEY : RED) : col, t,
            col === BLUE || (r === 3 && k === 2) ? 0xe4dcc8 : 0x2c2620, t.length > 3 ? 0.0075 : 0.009);
        }
    });
    stain(c, i, 0.045, 0.02, 0.05, 0.03, 0x66563c, 0.42, 69);
    inIsland(c, i, () => {
      // the wall's own thickness, pale, along the break
      c.strokeStyle = css(0xbdb6a2); c.lineWidth = 0.0042; c.lineJoin = "miter";
      c.beginPath();
      BREAK.forEach(([dx, ds], k) => c[k ? "lineTo" : "moveTo"](i.W - dx, i.H - ds));
      c.stroke();
    });
  });
  const iRight = blockIsland("rightKeys", RB, (c, i) => {
    base(c, i, KEYPLATE, { seed: 54 });
    inIsland(c, i, () => {
      const w = 0.032, h = 0.027, gx = 0.036, gy = 0.0322;
      key(c, 0.009, 0.01, w, h, BLUE, "FEED", 0xe4dcc8, 0.0075);
      key(c, 0.009 + gx, 0.01, w, h, KEY, "X/TIME", 0x2c2620, 0.007);
      key(c, 0.009 + gx * 2, 0.01, w, h, RED, "CLEAR", 0xe4dcc8, 0.0075);
      const num = [["7", "8", "9"], ["4", "5", "6"], ["1", "2", "3"], ["0", "00", "."]];
      num.forEach((row, r) => row.forEach((t, k) => key(c, 0.009 + gx * k, 0.01 + gy * (r + 1), w, h, KEY, t, 0x2c2620, 0.015)));
      const x = 0.127;
      key(c, x, 0.01, 0.029, h, KEY, "#/NS", 0x2c2620, 0.0075);
      key(c, x + 0.033, 0.01, 0.029, h, KEY, "@", 0x2c2620, 0.012);
      key(c, x, 0.01 + gy, 0.062, h, BLUE, "CHECK", 0xe4dcc8, 0.009);
      key(c, x, 0.01 + gy * 2, 0.062, h, KEY, "SUBTOTAL", 0x2c2620, 0.009);
      // seat of the big raised total key
      c.fillStyle = css(0x2a2018, 0.65);
      rr(c, 0.125, 0.104, 0.066, 0.046, 0.005); c.fill();
    });
    // grime on the keys that get used most: digits and total
    stain(c, i, 0.06, 0.092, 0.062, 0.062, 0x54422c, 0.5, 71);
    stain(c, i, 0.052, 0.078, 0.026, 0.024, 0x44331f, 0.5, 73);
    stain(c, i, 0.03, 0.142, 0.032, 0.022, 0x44331f, 0.55, 75);
    stain(c, i, 0.15, 0.125, 0.05, 0.035, 0x54422c, 0.45, 77);
  });
  const TOT = { x0: RB.x0 + 0.128, x1: RB.x0 + 0.188, s0: RB.s1 - 0.147, s1: RB.s1 - 0.108 };
  const iTotal = add("total", S(TOT.x0, TOT.s1, H + 0.008), X, neg(up), TOT.x1 - TOT.x0, TOT.s1 - TOT.s0, 1900, (c, i) => {
    base(c, i, RED, { seed: 56 });
    inIsland(c, i, () => {
      c.fillStyle = "rgba(255,240,220,0.3)"; c.fillRect(0.002, 0.0012, i.W - 0.004, 0.0022);
      text(c, "TOTAL", i.W / 2, i.H / 2, 0.012, css(0xe6dcc6, 0.92));
    });
    stain(c, i, i.W * 0.45, i.H * 0.6, i.W * 0.5, i.H * 0.55, 0x3f2c1c, 0.55, 79);
  });
  const iRedSide = add("redSide", V3(0, 0, 0), X, Y, 0.04, 0.01, 900, (c, i) => base(c, i, 0x6d382f, { seed: 58 }));
  const iBlockSide = add("blockSide", V3(0, 0, 0), X, Y, 0.1, 0.012, 700, (c, i) => {
    base(c, i, 0x827c6a, { seed: 60 });
    pixels(c, i, (u, v, p) => mix(p, hex(0x4c4030), 0.6 * smooth(0.005, 0.012, v + (fbm(u * 120, v * 120, 62) - 0.5) * 0.005)));
  });
  const iBroken = add("broken", V3(0, 0, 0), X, Y, 0.03, 0.012, 900, (c, i) => {
    base(c, i, 0xaca48f, { seed: 64 });
    pixels(c, i, (u, v, p) => mix(p, hex(0x4a4235), 0.82 * smooth(0.0016, 0.0046, v + (fbm(u * 500, v * 200, 66) - 0.5) * 0.003)));
  });
  const iGuts = add("guts", S(LB.x1 - 0.05, LB.s0 + 0.056, 0.001), X, neg(up), 0.05, 0.056, 1200, (c, i) => {
    base(c, i, 0x37382f, { seed: 68, mottle: 0.2 });
    inIsland(c, i, () => {
      c.strokeStyle = css(0x68664e, 0.6); c.lineWidth = 0.0012;
      for (const k of [0, 1, 2]) {
        c.beginPath(); c.moveTo(0.008, 0.016 + k * 0.009); c.lineTo(0.022 + k * 0.004, 0.02 + k * 0.009); c.lineTo(0.034 + k * 0.004, 0.056); c.stroke();
      }
      for (const [x, y] of [[0.026, 0.03], [0.034, 0.045], [0.045, 0.05]]) {
        c.fillStyle = css(0x77735f, 0.8); c.beginPath(); c.arc(x, y, 0.0033, 0, 7); c.fill();
        c.fillStyle = css(0x25261f); c.beginPath(); c.arc(x, y, 0.0015, 0, 7); c.fill();
      }
    });
    stain(c, i, 0.008, 0.05, 0.028, 0.022, 0x6f685a, 0.5, 81);
  });

  // ---- display pod, printer, switch ----
  const podX0 = -0.012, podX1 = 0.166;
  const windowPaint = (label, seed, cracked) => (c, i) => {
    base(c, i, BEIGE_TOP, { seed });
    const w = i.W, h = 0.0673;
    const wx = 0.015, wy = 0.01, ww = w - 0.03, wh = 0.044;
    inIsland(c, i, () => {
      c.fillStyle = "rgba(45,34,22,0.75)"; rr(c, wx - 0.005, wy - 0.005, ww + 0.01, wh + 0.008, 0.006); c.fill();
      c.fillStyle = "rgba(255,246,224,0.5)"; c.fillRect(wx - 0.002, wy + wh + 0.003, ww + 0.004, 0.0018);
      c.fillStyle = css(0x3a2d24); rr(c, wx - 0.003, wy - 0.003, ww + 0.006, wh + 0.005, 0.004); c.fill();
      const g = c.createLinearGradient(0, wy, 0, wy + wh);
      g.addColorStop(0, css(0x1c1a14)); g.addColorStop(1, css(0x302e26));
      c.fillStyle = g; rr(c, wx, wy, ww, wh, 0.002); c.fill();
      // unlit digit segments, barely there
      c.strokeStyle = css(0x5c6452, 0.22); c.lineWidth = 0.0018; c.lineCap = "butt";
      for (let k = 0; k < 8; k++) {
        const x = wx + 0.013 + k * ((ww - 0.026) / 8), y = wy + 0.01, a = 0.009, b = 0.012;
        for (const [x1, y1, x2, y2] of [[1.5, 0, a - 1.5e-3, 0], [a, 1.5, a, b - 1.5e-3], [a, b, a, 2 * b], [1.5, 2 * b, a - 1.5e-3, 2 * b], [0, b, 0, 2 * b], [0, 1.5, 0, b - 1.5e-3], [1.5, b, a - 1.5e-3, b]]) {
          const q = (v) => (v === 1.5 ? 1.5e-3 : v);
          c.beginPath(); c.moveTo(x + q(x1), y + q(y1)); c.lineTo(x + q(x2), y + q(y2)); c.stroke();
        }
      }
      text(c, label, w / 2, h - 0.0072, 0.0082, css(0x3f362a, 0.85), { spacing: 14 });
      if (cracked) {
        c.strokeStyle = css(0xb6b2a2, 0.7);
        const x = wx + ww, y = wy;
        for (const pts of [[[0, 0], [-0.016, 0.011], [-0.031, 0.015], [-0.052, 0.028]], [[-0.016, 0.011], [-0.02, 0.026], [-0.027, 0.036]]]) {
          for (let k = 1; k < pts.length; k++) {
            c.lineWidth = 0.0013 * (1 - (k - 1) / pts.length);
            c.beginPath(); c.moveTo(x + pts[k - 1][0], y + pts[k - 1][1]); c.lineTo(x + pts[k][0], y + pts[k][1]); c.stroke();
          }
        }
      }
    });
    pixels(c, i, (u, v, p) => {
      if (u < wx || u > wx + ww || v < wy || v > wy + wh) return p;
      const corner = 0.012 * (1 - smooth(0, 0.05, u - wx));
      const a = 0.42 * smooth(wy + wh - 0.016 - corner, wy + wh, v + (fbm(u * 90, v * 90, seed + 1) - 0.5) * 0.012);
      return mix(p, hex(0x8d887a), a);
    });
  };
  const iPodF = add("podF", V3(podX0, 0.3238, -0.108), X, V3(0, -0.066, 0.012), podX1 - podX0, 0.078, 1900, windowPaint("AMOUNT", 70, true));
  const iPodB = add("podB", V3(podX1, 0.3222, -0.15), neg(X), neg(Y), podX1 - podX0, 0.0645, 1500, windowPaint("TOTAL", 74, false));
  const iPodTop = add("podTop", V3(podX0, 0.33, -0.152), X, Z, podX1 - podX0, 0.056, 800, (c, i) => {
    base(c, i, BEIGE_TOP, { seed: 72 });
    stain(c, i, 0.13, 0.02, 0.09, 0.04, 0xa18c5c, 0.4, 83);
    stain(c, i, 0.04, 0.012, 0.07, 0.022, 0x928f84, 0.45, 85);
  });
  const iPodEnd = add("podEnd", V3(0, 0.33, -0.095), neg(Z), neg(Y), 0.058, 0.082, 700, (c, i) => {
    base(c, i, BEIGE_SIDE, { seed: 76 });
    inIsland(c, i, () => groove(c, 0.028, 0.006, 0.0016, 0.066));
    stain(c, i, 0.03, 0.082, 0.04, 0.016, 0x665b4a, 0.45, 87);
  });
  const iNeck = add("neck", V3(0, 0, 0), X, Y, 0.04, 0.045, 600, (c, i) => {
    base(c, i, 0x70695a, { seed: 78 });
    pixels(c, i, (u, v, p) => mix(p, hex(0x3a3025), 0.55 * smooth(0.02, 0.045, v)));
    inIsland(c, i, () => { for (let k = 0; k < 3; k++) groove(c, 0, 0.01 + k * 0.009, 0.04, 0.002); });
  });
  const iClear = add("clear", V3(0, 0, 0), X, Y, 0.12, 0.05, 500, (c, i) => {
    base(c, i, 0x6d5c48, { seed: 80, grain: 0.02 });
    stain(c, i, 0.03, 0.05, 0.1, 0.022, 0xc4bfae, 0.7, 89);
    stain(c, i, 0.11, 0.0, 0.05, 0.02, 0xc4bfae, 0.45, 91);
  });
  const iClearEdge = add("clearEdge", V3(0, 0.256, -0.038), neg(Z), neg(Y), 0.134, 0.048, 500, (c, i) => base(c, i, 0x5a4a3a, { seed: 82 }));
  const iRoll = add("roll", V3(0, 0, 0), X, Y, 0.08, 0.02, 500, (c, i) => {
    base(c, i, 0xc6c0ad, { seed: 84 });
  });
  const iRollEnd = add("rollEnd", V3(0, 0.241, -0.087), neg(Z), neg(Y), 0.062, 0.031, 600, (c, i) => {
    base(c, i, 0xbdb6a2, { seed: 86 });
    inIsland(c, i, () => {
      for (const r of [0.009, 0.016, 0.023]) { c.strokeStyle = css(0x6e6553, 0.35); c.lineWidth = 0.0014; c.beginPath(); c.arc(0.031, 0.031, r, 0, 7); c.stroke(); }
      c.fillStyle = css(0x4b3a28); c.beginPath(); c.arc(0.031, 0.031, 0.007, 0, 7); c.fill();
    });
  });
  const iPaper = add("paper", V3(-0.134, 0.305, 0), X, neg(Y), 0.062, 0.065, 1100, (c, i) => {
    base(c, i, 0xc9c3ae, { seed: 88 });
    inIsland(c, i, () => {
      const ink = css(0x4c473c, 0.55);
      c.fillStyle = ink; c.fillRect(0.018, 0.013, 0.026, 0.0034);
      for (let k = 0; k < 5; k++) {
        c.fillStyle = ink;
        c.fillRect(0.008, 0.023 + k * 0.007, 0.018 + (k % 3) * 0.005, 0.0022);
        c.fillRect(0.042, 0.023 + k * 0.007, 0.012, 0.0022);
      }
    });
    stain(c, i, 0.052, 0.008, 0.03, 0.026, 0x8d7a54, 0.45, 93);
  });
  const iKnobTop = add("knobTop", V3(SWx - 0.018, 0.226, SWz - 0.018), X, Z, 0.036, 0.036, 1400, (c, i) => {
    base(c, i, 0x55483b, { seed: 90 });
    inIsland(c, i, () => {
      c.translate(0.018, 0.018); c.rotate(-0.42);
      c.fillStyle = css(0x8b877c); c.beginPath(); c.arc(0, 0, 0.0095, 0, 7); c.fill();
      c.fillStyle = css(0x1a1510); c.fillRect(-0.0018, -0.007, 0.0036, 0.014);
      c.fillStyle = css(0xd6cdb6); c.fillRect(-0.0012, -0.0175, 0.0024, 0.0065);
    });
  });
  const iKnobSide = add("knobSide", V3(0, 0, 0), X, Y, 0.012, 0.016, 700, (c, i) => base(c, i, 0x473b31, { seed: 92 }));

  // ===================== geometry =====================
  const body = new Mesh(), drawer = new Mesh(), display = new Mesh();
  const cover = new Mesh(), paper = new Mesh(), knob = new Mesh();

  // ---- drawer shell ----
  {
    const w = 0.2, z0 = -0.21, z1 = 0.198, yb = 0.1, yt = 0.105, c = 0.005;
    body.face([V3(-w, 0, z0), V3(w, 0, z0), V3(w, 0, z1), V3(-w, 0, z1)], neg(Y), iBottom);
    for (const [s, isl] of [[1, iShellR], [-1, iShellL]]) {
      body.face([V3(s * w, 0, z1), V3(s * w, 0, z0), V3(s * w, yb, z0), V3(s * w, yb, z1)], V3(s, 0, 0), isl);
      body.face([V3(s * w, yb, z1), V3(s * w, yb, z0), V3(s * (w - c), yt, z0 + c), V3(s * (w - c), yt, z1)], V3(s, 1, 0), isl);
    }
    body.face([V3(-w, 0, z0), V3(w, 0, z0), V3(w, yb, z0), V3(-w, yb, z0)], neg(Z), iShellB);
    body.face([V3(-w, yb, z0), V3(w, yb, z0), V3(w - c, yt, z0 + c), V3(-w + c, yt, z0 + c)], V3(0, 1, -1), iShellB);
    body.face([V3(-w + c, yt, z0 + c), V3(w - c, yt, z0 + c), V3(w - c, yt, z1), V3(-w + c, yt, z1)], Y, iShellTop);
    const ox = 0.188, oy0 = 0.01, oy1 = 0.093;
    body.holed(
      [V3(-w, 0, z1), V3(w, 0, z1), V3(w, yb, z1), V3(w - c, yt, z1), V3(-w + c, yt, z1), V3(-w, yb, z1)],
      [V3(-ox, oy0, z1), V3(ox, oy0, z1), V3(ox, oy1, z1), V3(-ox, oy1, z1)], Z, iFrame);
    // shallow tunnel behind the drawer, dim
    const zi = 0.182;
    const q = (x, y, z) => V3(x, y, z);
    body.face([q(-ox, oy1, z1), q(ox, oy1, z1), q(ox, oy1, zi), q(-ox, oy1, zi)], neg(Y), iDark, { fit: true });
    body.face([q(-ox, oy0, z1), q(ox, oy0, z1), q(ox, oy0, zi), q(-ox, oy0, zi)], Y, iDark, { fit: true });
    for (const s of [-1, 1]) body.face([q(s * ox, oy0, z1), q(s * ox, oy1, z1), q(s * ox, oy1, zi), q(s * ox, oy0, zi)], V3(-s, 0, 0), iDark, { fit: true });
    body.face([q(-ox, oy0, zi), q(ox, oy0, zi), q(ox, oy1, zi), q(-ox, oy1, zi)], Z, iDark, { fit: true });
  }

  // ---- register body ----
  {
    const P = [[0.186, 0.105], [0.186, 0.126], [P2z, P2y], [P3z, P3y], [-0.008, 0.21], [-0.192, 0.21], [-0.202, 0.2], [-0.202, 0.105]];
    const Q = [[0.186, 0.105], [0.186, 0.121], [0.173, 0.13], [0.004, 0.189], [-0.009, 0.203], [-0.19, 0.203], [-0.195, 0.197], [-0.195, 0.105]];
    const isl = [iBodyFront, iBodyFront, iSlope, iRiser, iDeck, iBack, iBack];
    const a = 0.183, b = 0.19;
    for (let k = 0; k < 7; k++) {
      const [z0, y0] = P[k], [z1, y1] = P[k + 1];
      const out = V3(0, -(z1 - z0), y1 - y0).normalize();
      body.face([V3(-a, y0, z0), V3(a, y0, z0), V3(a, y1, z1), V3(-a, y1, z1)], out, isl[k]);
      for (const s of [-1, 1]) {
        const [qz0, qy0] = Q[k], [qz1, qy1] = Q[k + 1];
        body.face([V3(s * a, y0, z0), V3(s * b, qy0, qz0), V3(s * b, qy1, qz1), V3(s * a, y1, z1)],
          out.clone().add(V3(s, 0, 0)), isl[k]);
      }
    }
    for (const [s, i] of [[1, iSideR], [-1, iSideL]]) body.face(Q.map(([z, y]) => V3(s * b, y, z)), V3(s, 0, 0), i);
  }

  // ---- key blocks ----
  const block = (mesh, poly, h, topIsl, sideIsl, broken = [], taper = 0.0025, h0 = 0) => {
    const cx = poly.reduce((a, p) => a + p[0], 0) / poly.length;
    const cs = poly.reduce((a, p) => a + p[1], 0) / poly.length;
    const top = poly.map(([x, s]) => S(x, s, h0 + h));
    const bot = poly.map(([x, s], i) => {
      const jag = broken.includes(i) || broken.includes((i + poly.length - 1) % poly.length);
      return jag ? S(x, s, h0) : S(x + Math.sign(x - cx) * taper, s + Math.sign(s - cs) * taper, h0);
    });
    mesh.face(top, nrm, topIsl);
    for (let k = 0; k < poly.length; k++) {
      const j = (k + 1) % poly.length;
      const [x0, s0] = poly[k], [x1, s1] = poly[j];
      // polygon is counter-clockwise in (x, s), so the outside is to the right of each edge
      const out = X.clone().multiplyScalar(s1 - s0).addScaledVector(up, -(x1 - x0));
      mesh.face([top[k], top[j], bot[j], bot[k]], out, broken.includes(k) ? iBroken : sideIsl, { fit: true });
    }
  };
  {
    const { x0, x1, s0, s1 } = LB;
    // front right corner snapped off
    const jag = BREAK.map(([dx, ds]) => [x1 - dx, s0 + ds]);
    const poly = [[x0, s0], ...jag, [x1, s1], [x0, s1]];
    block(body, poly, H, iLeft, iBlockSide, [1, 2, 3, 4]);
    body.face([...jag, [x1, s0]].map(([x, s]) => S(x, s, 0.001)), nrm, iGuts);
    const R = RB;
    block(body, [[R.x0, R.s0], [R.x1, R.s0], [R.x1, R.s1], [R.x0, R.s1]], H, iRight, iBlockSide);
    block(body, [[TOT.x0, TOT.s0], [TOT.x1 - 0.002, TOT.s0], [TOT.x1 - 0.002, TOT.s1], [TOT.x0, TOT.s1]], 0.008, iTotal, iRedSide, [], 0.0015, H);
  }

  // ---- drawer ----
  {
    // front plate, its lip pried up and out beside the lock
    const st = [[-0.2, 0, 0], [-0.075, 0, 0], [-0.028, 0.002, 0.002], [0.018, 0.017, 0.015], [0.05, 0.01, 0.009], [0.09, -0.003, 0], [0.2, 0, 0]];
    const prof = (dy, dz) => [
      [zb, 0.004], [zf, 0.004], [zf, 0.076], [zf + dz, 0.092 + dy], [zf - 0.004 + dz, 0.097 + dy], [zb + dz * 0.7, 0.097 + dy],
    ].map(([z, y]) => [y, z]);
    const rings = st.map(([x, dy, dz]) => prof(dy, dz).map(([y, z]) => V3(x, y, z)));
    const isl = [iLip, iFront, iFront, iLip, iLip, iInner];
    const flat = st.map(([x]) => prof(0, 0).map(([y, z]) => V3(x, y, z)));
    const outs = [neg(Y), Z, Z, V3(0, 1, 1), Y, neg(Z)];
    const faceN = (k, e) => {
      const a = rings[k][e], b = rings[k + 1][e], d = rings[k][(e + 1) % 6], f = rings[k + 1][(e + 1) % 6];
      const n = b.clone().add(f).sub(a).sub(d).cross(d.clone().add(f).sub(a).sub(b)).normalize();
      return n.dot(outs[e]) < 0 ? n.negate() : n;
    };
    for (let k = 0; k < rings.length - 1; k++) {
      for (let e = 0; e < 6; e++) {
        const at = (j) => {
          const n = faceN(k, e);
          if (j === 0 && k > 0) n.add(faceN(k - 1, e));
          if (j === 1 && k < rings.length - 2) n.add(faceN(k + 1, e));
          return n.normalize();
        };
        const q = [rings[k][e], rings[k + 1][e], rings[k + 1][(e + 1) % 6], rings[k][(e + 1) % 6]];
        const f = [flat[k][e], flat[k + 1][e], flat[k + 1][(e + 1) % 6], flat[k][(e + 1) % 6]];
        drawer.face([q[0], q[1], q[2]], outs[e], isl[e], { normals: [at(0), at(1), at(1)], at: [f[0], f[1], f[2]] });
        drawer.face([q[0], q[2], q[3]], outs[e], isl[e], { normals: [at(0), at(1), at(0)], at: [f[0], f[2], f[3]] });
      }
    }
    drawer.face(rings[0], neg(X), iEnd);
    drawer.face(rings[rings.length - 1], X, iEnd);

    // box behind the front
    const x = 0.186, xi = 0.181, y0 = 0.014, y1 = 0.086, ty = 0.074, za = 0.182;
    for (const s of [-1, 1]) {
      drawer.face([V3(s * x, y1, zb), V3(s * x, y1, za), V3(s * x, y0, za), V3(s * x, y0, zb)], V3(s, 0, 0), iWall, { fit: true });
      drawer.face([V3(s * xi, y1, zb), V3(s * xi, y1, za), V3(s * x, y1, za), V3(s * x, y1, zb)], Y, iLip);
      drawer.face([V3(s * xi, y1, zb), V3(s * xi, y1, za), V3(s * xi, ty, za), V3(s * xi, ty, zb)], V3(-s, 0, 0), iWall, { fit: true });
    }
    drawer.face([V3(-x, y0, za), V3(x, y0, za), V3(x, y0, zb), V3(-x, y0, zb)], neg(Y), iCupFloor, { fit: true });

    // coin tray: five empty cups
    const cz0 = 0.222, cz1 = 0.309, cy = 0.044;
    const T = (a, b, c, d) => drawer.face([V3(a, ty, c), V3(b, ty, c), V3(b, ty, d), V3(a, ty, d)], Y, iTray);
    T(-xi, xi, za, cz0);
    T(-xi, xi, cz1, zb);
    let edge = -xi;
    for (let k = 0; k < 5; k++) {
      const a = -0.182 + 0.006 + k * (CUPW + 0.006), b = a + CUPW;
      T(edge, a, cz0, cz1);
      edge = b;
      const fa = a + 0.008, fb = b - 0.008, f0 = cz0 + 0.02, f1 = cz1 - 0.006;
      drawer.face([V3(a, ty, cz0), V3(b, ty, cz0), V3(fb, cy, f0), V3(fa, cy, f0)], V3(0, 1, 1), iCupWall, { fit: true });
      drawer.face([V3(b, ty, cz1), V3(a, ty, cz1), V3(fa, cy, f1), V3(fb, cy, f1)], V3(0, 1, -1), iCupWall, { fit: true });
      drawer.face([V3(a, ty, cz1), V3(a, ty, cz0), V3(fa, cy, f0), V3(fa, cy, f1)], V3(1, 1, 0), iCupWall, { fit: true });
      drawer.face([V3(b, ty, cz0), V3(b, ty, cz1), V3(fb, cy, f1), V3(fb, cy, f0)], V3(-1, 1, 0), iCupWall, { fit: true });
      drawer.face([V3(fa, cy, f0), V3(fb, cy, f0), V3(fb, cy, f1), V3(fa, cy, f1)], Y, iCupFloor, { fit: true });
    }
    T(edge, xi, cz0, cz1);
  }

  // round bosses: lock and mode switch
  const boss = (mesh, centre, axis, r0, r1, h, n, capIsl, sideIsl) => {
    const a = (Math.abs(axis.y) > 0.9 ? X : Y).clone().cross(axis).normalize();
    const b = axis.clone().cross(a);
    const dir = (k) => a.clone().multiplyScalar(Math.cos((k / n) * Math.PI * 2)).addScaledVector(b, Math.sin((k / n) * Math.PI * 2));
    const lo = [], hi = [];
    for (let k = 0; k < n; k++) {
      lo.push(centre.clone().addScaledVector(dir(k), r0));
      hi.push(centre.clone().addScaledVector(dir(k), r1).addScaledVector(axis, h));
    }
    for (let k = 0; k < n; k++) {
      const j = (k + 1) % n;
      mesh.face([lo[k], lo[j], hi[j], hi[k]], dir(k + 0.5), sideIsl, { fit: true, normals: [dir(k), dir(j), dir(j), dir(k)] });
    }
    mesh.face(hi, axis, capIsl);
  };
  boss(drawer, V3(0, 0.05, zf), Z, 0.0135, 0.012, 0.006, 10, iLock, iSteel);
  boss(knob, V3(SWx, 0.21, SWz), Y, 0.019, 0.016, 0.016, 12, iKnobTop, iKnobSide);

  // ---- display pod ----
  {
    const pr = [[-0.102, 0.248], [-0.096, 0.2565], [-0.108, 0.3238], [-0.116, 0.33], [-0.142, 0.33], [-0.15, 0.3222], [-0.15, 0.2577], [-0.142, 0.248]];
    const isl = [iPodF, iPodF, iPodTop, iPodTop, iPodTop, iPodB, iNeck, iNeck];
    const mid = V3(0, 0.29, -0.124);
    for (let k = 0; k < 8; k++) {
      const [z0, y0] = pr[k], [z1, y1] = pr[(k + 1) % 8];
      const out = V3(0, (y0 + y1) / 2 - mid.y, (z0 + z1) / 2 - mid.z);
      display.face([V3(podX0, y0, z0), V3(podX1, y0, z0), V3(podX1, y1, z1), V3(podX0, y1, z1)], out, isl[k], { fit: k >= 6 });
    }
    display.face(pr.map(([z, y]) => V3(podX0, y, z)), neg(X), iPodEnd);
    display.face(pr.map(([z, y]) => V3(podX1, y, z)), X, iPodEnd);
    const x0 = 0.052, x1 = 0.102, z0 = -0.14, z1 = -0.11, y0 = 0.21, y1 = 0.249;
    const c = [[x0, z1], [x1, z1], [x1, z0], [x0, z0]];
    const outs = [Z, X, neg(Z), neg(X)];
    for (let k = 0; k < 4; k++) {
      const [ax, az] = c[k], [bx, bz] = c[(k + 1) % 4];
      display.face([V3(ax, y1, az), V3(bx, y1, bz), V3(bx, y0, bz), V3(ax, y0, az)], outs[k], iNeck, { fit: true });
    }
  }

  // ---- printer: paper roll, torn receipt, clear cover ----
  {
    const zc = -0.118, yc = 0.21, r = 0.03, xa = -0.134, xb = -0.072, n = 6;
    const pt = (k, x) => V3(x, yc + Math.sin((k / n) * Math.PI) * r, zc + Math.cos((k / n) * Math.PI) * r);
    const nm = (k) => V3(0, Math.sin((k / n) * Math.PI), Math.cos((k / n) * Math.PI));
    for (let k = 0; k < n; k++) {
      paper.face([pt(k, xa), pt(k, xb), pt(k + 1, xb), pt(k + 1, xa)], nm(k + 0.5), iRoll,
        { fit: true, normals: [nm(k), nm(k), nm(k + 1), nm(k + 1)] });
    }
    for (const [x, s] of [[xa, -1], [xb, 1]]) {
      const ring = [];
      for (let k = 0; k <= n; k++) ring.push(pt(k, x));
      paper.face(ring, V3(s, 0, 0), iRollEnd, { fit: false });
    }
    // receipt feeding up through the cover and curling forward, torn off
    const a0 = V3(xa, 0.2382, -0.112), a1 = V3(xb, 0.2382, -0.112);
    const b0 = V3(xa, 0.283, -0.092), b1 = V3(xb, 0.283, -0.092);
    const t = [V3(xa, 0.305, -0.064), V3(-0.112, 0.297, -0.07), V3(-0.094, 0.303, -0.066), V3(xb, 0.295, -0.072)];
    paper.face([a0, a1, b1, b0], V3(0, 0, 1), iPaper);
    paper.face([b0, b1, t[3], t[2], t[1], t[0]], V3(0, 0.5, 1), iPaper);

    const pr = [[-0.04, 0.21], [-0.046, 0.234], [-0.067, 0.249], [-0.11, 0.254], [-0.148, 0.243], [-0.17, 0.21]];
    const cx0 = -0.166, cx1 = -0.04;
    const mid = V3(0, 0.2, -0.105);
    const seg = (k) => {
      const [z0, y0] = pr[k], [z1, y1] = pr[k + 1];
      return V3(0, z0 - z1, y1 - y0).normalize();
    };
    const vn = (k) => {
      const v = V3(0, 0, 0);
      if (k > 0) v.add(seg(k - 1));
      if (k < pr.length - 1) v.add(seg(k));
      return v.normalize();
    };
    for (let k = 0; k < pr.length - 1; k++) {
      const [z0, y0] = pr[k], [z1, y1] = pr[k + 1];
      const out = V3(0, (y0 + y1) / 2 - mid.y, (z0 + z1) / 2 - mid.z);
      cover.face([V3(cx0, y0, z0), V3(cx1, y0, z0), V3(cx1, y1, z1), V3(cx0, y1, z1)], out, iClear,
        { fit: true, normals: [vn(k), vn(k), vn(k + 1), vn(k + 1)] });
    }
    for (const [x, s] of [[cx0, -1], [cx1, 1]]) cover.face(pr.map(([z, y]) => V3(x, y, z)), V3(s, 0, 0), iClearEdge, { fit: false });
  }

  // ===================== texture =====================
  pack(list);
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = SIZE;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  ctx.fillStyle = "#8a8272";
  ctx.fillRect(0, 0, SIZE, SIZE);
  for (const i of list) i.paint(ctx, i);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;

  const mat = (o) => new THREE.MeshStandardMaterial({ map, ...o });
  const plastic = mat({ roughness: 0.68, metalness: 0 });
  const paint = mat({ roughness: 0.62, metalness: 0.12 });
  const clear = mat({ roughness: 0.2, metalness: 0, transparent: true, opacity: 0.4, side: THREE.DoubleSide, depthWrite: false });
  const sheet = mat({ roughness: 0.9, metalness: 0, side: THREE.DoubleSide });

  const group = new THREE.Group();
  group.name = "cash register";
  for (const [name, m, material] of [
    ["body", body, plastic], ["drawer", drawer, paint], ["customer_display", display, plastic],
    ["paper", paper, sheet], ["mode_switch", knob, plastic], ["printer_cover", cover, clear],
  ]) {
    const mesh = new THREE.Mesh(m.geometry(), material);
    mesh.name = name;
    mesh.castShadow = name !== "printer_cover";
    mesh.receiveShadow = true;
    group.add(mesh);
  }
  return group;
}
