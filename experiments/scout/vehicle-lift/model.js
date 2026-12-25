import * as THREE from "three";

// Two-post vehicle lift, abandoned. 3.4 wide, 1.3 deep, 2.85 tall (before the 15 degree turn).

// ---------- texture ----------
const S = 1024;
const TOP = 2.85;
const reg = (x, y, w, h) => ({ x, y, w, h });
const R = {
  colL: reg(0, 0, 128, 1024),    // left column, side faces (0.24 m wide, full height)
  colR: reg(128, 0, 128, 1024),  // right column, side faces
  back: reg(256, 0, 128, 1024),  // outer web (0.34 m)
  inside: reg(384, 0, 128, 1024),// inside of the channel
  lip: reg(512, 0, 32, 1024),
  arm: [0, 1, 2, 3].map(i => reg(552, 4 + i * 44, 220, 40)),
  tip: [0, 1, 2, 3].map(i => reg(784, 4 + i * 44, 232, 40)),
  plate: [reg(552, 188, 216, 324), reg(780, 188, 216, 324)],
  sleeve: [reg(552, 524, 150, 220), reg(712, 524, 150, 220)],
  cover: reg(552, 760, 464, 84),
  padTop: reg(872, 524, 100, 100),
  padSide: reg(872, 634, 140, 30),
  steel: reg(872, 674, 60, 70),
  screw: reg(944, 674, 60, 70),
  motor: reg(552, 856, 180, 130),
  tank: reg(744, 856, 150, 130),
  knob: reg(906, 856, 50, 50),
  hose: reg(906, 916, 100, 40),
  rusty: reg(964, 856, 52, 52),
};

function hash(i, j, s) {
  let h = Math.imul(i | 0, 374761393) ^ Math.imul(j | 0, 668265263) ^ Math.imul(s | 0, 1442695041);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
function vn(x, y, s) {
  const i = Math.floor(x), j = Math.floor(y);
  let fx = x - i, fy = y - j;
  fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
  const a = hash(i, j, s), b = hash(i + 1, j, s), c = hash(i, j + 1, s), d = hash(i + 1, j + 1, s);
  return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
}
const fbm = (x, y, s) => vn(x, y, s) * 0.55 + vn(x * 2.3, y * 2.3, s + 7) * 0.3 + vn(x * 5.3, y * 5.3, s + 13) * 0.15;
const clamp = v => v < 0 ? 0 : v > 1 ? 1 : v;
const sm = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const hex = h => [(h >> 16) & 255, (h >> 8) & 255, h & 255];
const mix = (c, d, t) => [c[0] + (d[0] - c[0]) * t, c[1] + (d[1] - c[1]) * t, c[2] + (d[2] - c[2]) * t];

const BLUE = hex(0x46515d), BLUE_FADE = hex(0x4f5a64), OCHRE = hex(0x6f6147), STEEL = hex(0x76736c),
  BARE = hex(0x68665f), RUST = hex(0x55392a), RUST2 = hex(0x614431), RUST_D = hex(0x493326),
  GREASE = hex(0x2f2b25), RUBBER = hex(0x363533), OXIDE = hex(0x42413e), GREY = hex(0x6a6c66);

// rust: amount a (0..1), placed at metres (mx, my)
function rust(c, a, mx, my, seed) {
  if (a <= 0) return c;
  let col = mix(RUST, RUST2, sm(0.3, 0.7, fbm(mx * 14, my * 14, seed + 3)));
  col = mix(col, RUST_D, sm(0.55, 0.8, fbm(mx * 34, my * 34, seed + 5)) * 0.6);
  col = mix(col, RUST_D, sm(0.66, 0.86, vn(mx * 110, my * 110, seed + 9)) * 0.35);
  return mix(c, col, clamp(a));
}

// one soft film rising from the foot of a part, its upper edge ragged and fading out
function footRust(c, mx, y, seed, reach) {
  const top = reach * (0.65 + 0.7 * fbm(mx * 9, y * 2.5, seed)) + (fbm(mx * 34, y * 26, seed + 1) - 0.5) * 0.1;
  const a = 1 - sm(top * 0.2, top * 1.25, y);
  return rust(c, a * (0.86 + 0.1 * fbm(mx * 30, y * 30, seed + 4)), mx, y, seed);
}

function paint(ctx, r, fn, seed) {
  const img = ctx.createImageData(r.w, r.h);
  for (let j = 0; j < r.h; j++) for (let i = 0; i < r.w; i++) {
    let c = fn((i + 0.5) / r.w, 1 - (j + 0.5) / r.h, i, j);
    const slow = (fbm((r.x + i) / 46, (r.y + j) / 60, seed + 100) - 0.5) * 0.16;
    const grain = (vn((r.x + i) / 1.7, (r.y + j) / 1.7, seed + 200) - 0.5) * 0.105;
    const k = 1 + slow + grain;
    const o = (j * r.w + i) * 4;
    img.data[o] = c[0] * k; img.data[o + 1] = c[1] * k; img.data[o + 2] = c[2] * k; img.data[o + 3] = 255;
  }
  ctx.putImageData(img, r.x, r.y);
}

function makeTexture() {
  const cv = document.createElement("canvas");
  cv.width = cv.height = S;
  const g = cv.getContext("2d");
  g.fillStyle = "#46515d"; g.fillRect(0, 0, S, S);

  const fade = (mx, y, seed) => mix(BLUE, BLUE_FADE, sm(0.35, 0.75, fbm(mx * 3, y * 1.3, seed)));

  // column sides and back
  for (const [r, w, seed] of [[R.colL, 0.24, 11], [R.colR, 0.24, 23], [R.back, 0.34, 37]]) {
    paint(g, r, (s, t) => {
      const mx = s * w, y = t * TOP;
      let c = fade(mx, y, seed);
      // rolled edges of the channel
      const e = Math.min(s, 1 - s) * w;
      c = mix(c, [150, 158, 164], (1 - sm(0.004, 0.012, e)) * 0.28);
      c = mix(c, [20, 24, 28], sm(0.006, 0.012, e) * (1 - sm(0.014, 0.024, e)) * 0.14);
      return footRust(c, mx, y, seed, 0.66);
    }, seed);
  }
  // inside of the channel: grease film, lock slots
  paint(g, R.inside, (s, t) => {
    const mx = s * 0.29, y = t * TOP;
    let c = fade(mx, y, 41);
    const mid = 1 - sm(0.12, 0.5, Math.abs(s - 0.5) + (fbm(mx * 12, y * 3, 43) - 0.5) * 0.25);
    const film = 0.38 + 0.42 * mid + (fbm(mx * 10, y * 1.6, 45) - 0.5) * 0.3;
    c = mix(c, GREASE, clamp(film) * (1 - 0.35 * sm(2.55, 2.85, y)));
    const slot = Math.abs(s - 0.5) * 0.29, ph = ((y - 0.3) % 0.16 + 0.16) % 0.16;
    if (y > 0.35 && y < 2.6 && slot < 0.028) {
      if (ph < 0.055) c = mix(c, [18, 17, 15], 0.75);
      else if (ph < 0.067) c = mix(c, [130, 126, 116], 0.35);
    }
    return footRust(c, mx, y, 47, 0.55);
  }, 41);
  paint(g, R.lip, (s, t) => {
    const mx = s * 0.06, y = t * TOP;
    let c = mix(fade(mx, y, 51), [150, 158, 164], (1 - sm(0.05, 0.25, s)) * 0.22);
    return footRust(c, mx + 1, y, 53, 0.66);
  }, 51);

  // base plates: the same film all over, a little thinner here and there
  R.plate.forEach((r, k) => paint(g, r, (s, t) => {
    const mx = s * 0.68, mz = t * 0.92;
    const film = 0.78 + 0.17 * sm(0.25, 0.75, fbm(mx * 4, mz * 4, 65 + k));
    return rust(fade(mx, mz, 61 + k), film, mx, mz, 67 + k);
  }, 61 + k));

  // carriages: plain blue, edges rubbed a little
  R.sleeve.forEach((r, k) => paint(g, r, (s, t) => {
    const mx = s * 0.4, y = t * 0.55;
    let c = mix(fade(mx, y, 71 + k), [28, 33, 38], 0.14);
    const e = Math.min(mx, 0.4 - mx, y, 0.55 - y);
    c = mix(c, [150, 156, 160], (1 - sm(0.004, 0.014, e)) * 0.32);
    // welded stiffener and two bolt heads
    const ly = Math.abs(y - 0.36);
    if (mx > 0.04 && mx < 0.36) {
      if (ly < 0.008) c = mix(c, [160, 168, 174], 0.3);
      else if (y < 0.352 && y > 0.335) c = mix(c, [15, 18, 22], 0.32);
    }
    for (const bx of [0.1, 0.3]) {
      const d = Math.hypot(mx - bx, y - 0.17);
      if (d < 0.022) c = mix(STEEL, [30, 30, 30], sm(-0.012, 0.014, (0.17 - y) + (mx - bx)) * 0.55);
      else if (d < 0.03) c = mix(c, [18, 20, 22], 0.4);
    }
    return c;
  }, 71 + k));

  paint(g, R.cover, (s, t) => {
    const mx = s * 2.1, mz = t * 0.38;
    let c = mix(fade(mx, mz, 81), GREY, 0.45);
    // folds of the ramped cover
    const f = Math.min(Math.abs(t - 0.2), Math.abs(t - 0.8));
    if (f < 0.035) c = mix(c, [165, 168, 168], 0.22);
    const end = Math.min(mx, 2.1 - mx);
    const n = (fbm(mx * 8, mz * 12, 83) - 0.5) * 0.28;
    return rust(c, sm(-0.22, 0.2, 0.17 + n * 0.6 - end) * 0.88, mx, mz, 85);
  }, 81);

  // arms: ochre, thin rubbed line along the edges
  const armBase = (mx, my, seed) => mix(OCHRE, [117, 105, 81], sm(0.4, 0.75, fbm(mx * 5, my * 9, seed)) * 0.6);
  R.arm.forEach((r, k) => paint(g, r, (s, t) => {
    const mx = s * 0.56, my = t * 0.09;
    let c = armBase(mx, my, 91 + k);
    const e = Math.min(t, 1 - t);
    c = mix(c, STEEL, (1 - sm(0.03, 0.13, e)) * sm(0.45, 0.7, fbm(mx * 11, t, 95 + k)) * 0.7);
    // collar at the mouth of the outer tube
    if (s > 0.91) c = mix(c, [40, 34, 22], 0.22);
    if (s > 0.895 && s <= 0.91) c = mix(c, [185, 170, 135], 0.4);
    return c;
  }, 91 + k));
  R.tip.forEach((r, k) => paint(g, r, (s, t) => {
    const mx = s * 0.42, my = t * 0.07;
    let c = armBase(mx, my, 101 + k);
    const n = (fbm(mx * 22, my * 40, 103 + k) - 0.5) * 0.3 + (vn(mx * 90, my * 90, 104 + k) - 0.5) * 0.08;
    const w = sm(-0.09, 0.11, s - 0.7 + n);
    const bare = mix(BARE, STEEL, fbm(mx * 30, my * 30, 105 + k));
    c = mix(c, mix(bare, RUST2, sm(0.5, 0.8, fbm(mx * 17, my * 25, 106 + k)) * 0.55), w * 0.95);
    const e = Math.min(t, 1 - t);
    c = mix(c, STEEL, (1 - sm(0.04, 0.16, e)) * sm(0.2, 0.7, s) * 0.75);
    return c;
  }, 101 + k));

  // rubber pad: moulded rings
  paint(g, R.padTop, (s, t) => {
    const d = Math.hypot(s - 0.5, t - 0.5) * 2;
    let c = RUBBER;
    for (const rr of [0.36, 0.68]) {
      if (Math.abs(d - rr) < 0.045) c = mix(RUBBER, [8, 8, 8], 0.55);
      else if (Math.abs(d - rr - 0.08) < 0.035) c = mix(RUBBER, [130, 128, 122], 0.35);
    }
    return mix(c, [115, 110, 100], sm(0.84, 0.98, d) * 0.3);
  }, 111);
  paint(g, R.padSide, (s, t) => mix(mix(RUBBER, [110, 106, 98], sm(0.72, 0.95, t) * 0.45), [10, 10, 10], sm(0.55, 0.9, 1 - t) * 0.3), 112);
  paint(g, R.steel, (s, t) => rust(STEEL, sm(0.35, 0.85, fbm(s * 3, t * 3, 113)) * 0.45, s * 0.1, t * 0.1, 113), 113);
  paint(g, R.screw, (s, t) => {
    const ph = (t * 6 + s * 0.6) % 1;
    let c = rust(STEEL, 0.25 + 0.3 * sm(0.4, 0.8, fbm(s * 3, t * 3, 115)), s * 0.1, t * 0.1, 115);
    return ph < 0.4 ? mix(c, [20, 18, 15], 0.5) : mix(c, [170, 166, 155], sm(0.65, 0.85, ph) * 0.3);
  }, 115);
  paint(g, R.motor, (s, t) => {
    let c = OXIDE;
    // cooling fins
    if (t > 0.14 && t < 0.72) {
      const ph = (s * 28) % 1;
      c = ph < 0.4 ? mix(OXIDE, [8, 8, 8], 0.5) : mix(OXIDE, [140, 138, 130], ph > 0.82 ? 0.3 : 0.04);
    } else if (Math.abs(t - 0.77) < 0.02 || Math.abs(t - 0.11) < 0.02) c = mix(OXIDE, [150, 148, 140], 0.3);
    return mix(c, [125, 120, 108], sm(0.8, 1, t) * 0.25);
  }, 117);
  paint(g, R.tank, (s, t) => {
    let c = mix(GREY, [40, 44, 44], 0.12);
    if (Math.abs(t - 0.86) < 0.02) c = mix(c, [20, 20, 20], 0.45);
    if (Math.abs(t - 0.9) < 0.018) c = mix(c, [190, 190, 180], 0.3);
    return mix(c, GREASE, sm(0.55, 0.95, 1 - t + (fbm(s * 5, t * 5, 119) - 0.5) * 0.3) * 0.4);
  }, 119);
  paint(g, R.knob, () => hex(0x2e2d2b), 121);
  paint(g, R.hose, (s, t) => mix(hex(0x333230), [120, 116, 105], sm(0.6, 1, t) * 0.18), 122);
  paint(g, R.rusty, (s, t) => rust(BLUE, 0.85, s * 0.13, t * 0.13, 123), 123);

  // ---- print ----
  // Drawn in millimetres so the letters keep their true shape on the column.
  const plateOn = (r, yMid, wMm, hMm, draw) => {
    g.save();
    g.translate(r.x + r.w / 2, r.h * (1 - yMid / TOP));
    g.scale(r.w / 240, r.h / (TOP * 1000));
    g.fillStyle = "rgba(20,24,28,0.45)"; g.fillRect(-wMm / 2 + 3, -hMm / 2 + 7, wMm, hMm);
    g.fillStyle = "#a69d86"; g.fillRect(-wMm / 2, -hMm / 2, wMm, hMm);
    g.fillStyle = "#33312c"; g.textAlign = "center"; g.textBaseline = "middle";
    draw();
    // film of dirt over the plate, thicker low down
    const gr = g.createLinearGradient(0, -hMm / 2, 0, hMm / 2);
    gr.addColorStop(0, "rgba(90,74,54,0.08)"); gr.addColorStop(1, "rgba(90,74,54,0.34)");
    g.fillStyle = gr; g.fillRect(-wMm / 2, -hMm / 2, wMm, hMm);
    g.fillStyle = "#4c493f";
    for (const x of [-1, 1]) for (const y of [-1, 1]) { g.beginPath(); g.arc(x * (wMm / 2 - 11), y * (hMm / 2 - 11), 5, 0, 7); g.fill(); }
    g.restore();
  };
  plateOn(R.colR, 1.92, 184, 250, () => {
    g.font = "bold 36px Arial, sans-serif"; g.fillText("MAX LOAD", 0, -80);
    g.font = "bold 84px Arial, sans-serif"; g.fillText("3.5 t", 0, -10);
    g.fillRect(-72, 40, 144, 5);
    g.font = "bold 28px Arial, sans-serif"; g.fillText("USE ALL", 0, 66); g.fillText("FOUR PADS", 0, 96);
  });
  plateOn(R.colL, 1.94, 180, 170, () => {
    g.fillStyle = "#73372f"; g.fillRect(-90, -85, 180, 56);
    g.fillStyle = "#c3bba6"; g.font = "bold 34px Arial, sans-serif"; g.fillText("DANGER", 0, -55);
    g.fillStyle = "#33312c"; g.font = "bold 34px Arial, sans-serif"; g.fillText("STAND", 0, 3); g.fillText("CLEAR", 0, 45);
  });

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

// ---------- geometry ----------
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const uvr = (r, s, t) => [(r.x + 1.5 + clamp(s) * (r.w - 3)) / S, 1 - (r.y + r.h - 1.5 - clamp(t) * (r.h - 3)) / S];
const colUV = (r, s, y) => [(r.x + 1.5 + clamp(s) * (r.w - 3)) / S, 1 - (r.h * (1 - y / TOP)) / S];

class Builder {
  constructor() { this.p = []; this.n = []; this.t = []; }
  // triangle facing the way `out` points; smooth normals optional
  tri(p, t, out, n) {
    const f = V(0, 0, 0).subVectors(p[1], p[0]).cross(V(0, 0, 0).subVectors(p[2], p[0]));
    const order = f.dot(out) < 0 ? [0, 2, 1] : [0, 1, 2];
    f.normalize(); if (order[1] === 2) f.negate();
    for (const i of order) {
      this.p.push(p[i].x, p[i].y, p[i].z);
      const nn = n ? n[i] : f;
      this.n.push(nn.x, nn.y, nn.z);
      this.t.push(t[i][0], t[i][1]);
    }
  }
  quad(p, t, out, n) {
    this.tri([p[0], p[1], p[2]], [t[0], t[1], t[2]], out, n && [n[0], n[1], n[2]]);
    this.tri([p[0], p[2], p[3]], [t[0], t[2], t[3]], out, n && [n[0], n[2], n[3]]);
  }
  mesh(mat, name) {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(this.t, 2));
    const m = new THREE.Mesh(g, mat);
    m.name = name; m.castShadow = m.receiveShadow = true;
    return m;
  }
}

// vertical prism from a plan outline [[x,z]...] (convex), y0..y1
function prism(b, pts, y0, y1, r, { top = true, bottom = true, skip = [], sideUV, capUV } = {}) {
  const xs = pts.map(p => p[0]), zs = pts.map(p => p[1]);
  const x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs);
  const cx = xs.reduce((a, c) => a + c, 0) / pts.length, cz = zs.reduce((a, c) => a + c, 0) / pts.length;
  const cap = capUV || ((x, z) => uvr(r, (x - x0) / (x1 - x0), (z1 - z) / (z1 - z0)));
  for (let i = 0; i < pts.length; i++) {
    if (skip.includes(i)) continue;
    const a = pts[i], c = pts[(i + 1) % pts.length];
    const out = V((a[0] + c[0]) / 2 - cx, 0, (a[1] + c[1]) / 2 - cz);
    const uv = sideUV ? sideUV(a, c, y0, y1, i) : [uvr(r, 0, 0), uvr(r, 1, 0), uvr(r, 1, 1), uvr(r, 0, 1)];
    b.quad([V(a[0], y0, a[1]), V(c[0], y0, c[1]), V(c[0], y1, c[1]), V(a[0], y1, a[1])], uv, out);
  }
  for (const [on, y, dir] of [[top, y1, 1], [bottom, y0, -1]]) {
    if (!on) continue;
    for (let i = 1; i < pts.length - 1; i++) {
      const tri = [pts[0], pts[i], pts[i + 1]];
      b.tri(tri.map(p => V(p[0], y, p[1])), tri.map(p => cap(p[0], p[1])), V(0, dir, 0));
    }
  }
}

// turned part along `axis` from `o`: rings [[radius, height]...]
function lathe(b, o, axis, rings, sides, r, { capTop = true, capBottom = false, capR, sideRep = 1 } = {}) {
  const w = axis.clone().normalize();
  const u = Math.abs(w.y) > 0.9 ? V(1, 0, 0) : V(0, 1, 0).cross(w).normalize();
  const v = w.clone().cross(u).normalize();
  const dir = k => { const a = k / sides * Math.PI * 2; return u.clone().multiplyScalar(Math.cos(a)).addScaledVector(v, Math.sin(a)); };
  const at = (k, ring) => o.clone().addScaledVector(w, ring[1]).addScaledVector(dir(k), ring[0]);
  const h0 = rings[0][1], h1 = rings[rings.length - 1][1];
  for (let j = 0; j < rings.length - 1; j++) {
    const a = rings[j], c = rings[j + 1];
    const dr = c[0] - a[0], dh = c[1] - a[1], len = Math.hypot(dr, dh);
    const nrm = k => dir(k).multiplyScalar(dh / len).addScaledVector(w, -dr / len);
    for (let k = 0; k < sides; k++) {
      const s0 = k / sides * sideRep, s1 = (k + 1) / sides * sideRep;
      const t0 = (a[1] - h0) / (h1 - h0), t1 = (c[1] - h0) / (h1 - h0);
      b.quad([at(k, a), at(k + 1, a), at(k + 1, c), at(k, c)],
        [uvr(r, s0, t0), uvr(r, s1, t0), uvr(r, s1, t1), uvr(r, s0, t1)],
        dir(k + 0.5), [nrm(k), nrm(k + 1), nrm(k + 1), nrm(k)]);
    }
  }
  const cr = capR || r;
  for (const [on, ring, sgn] of [[capTop, rings[rings.length - 1], 1], [capBottom, rings[0], -1]]) {
    if (!on) continue;
    const uv = k => { const a = k / sides * Math.PI * 2; return uvr(cr, 0.5 + 0.49 * Math.cos(a), 0.5 + 0.49 * Math.sin(a)); };
    for (let k = 1; k < sides - 1; k++)
      b.tri([at(0, ring), at(k, ring), at(k + 1, ring)], [uv(0), uv(k), uv(k + 1)], w.clone().multiplyScalar(sgn));
  }
}

// square tube from a to b along local axes
function beam(bld, o, ex, ey, ez, l0, l1, hy, hz, r, { start = true, end = true, s0 = 0, s1 = 1 } = {}) {
  const P = (l, y, z) => o.clone().addScaledVector(ex, l).addScaledVector(ey, y).addScaledVector(ez, z);
  const faces = [
    [[-hz, hy], [hz, hy], ey],
    [[hz, -hy], [-hz, -hy], ey.clone().negate()],
    [[hz, hy], [hz, -hy], ez],
    [[-hz, -hy], [-hz, hy], ez.clone().negate()],
  ];
  for (const [[za, ya], [zb, yb], out] of faces)
    bld.quad([P(l0, ya, za), P(l1, ya, za), P(l1, yb, zb), P(l0, yb, zb)],
      [uvr(r, s0, 0), uvr(r, s1, 0), uvr(r, s1, 1), uvr(r, s0, 1)], out);
  for (const [on, l, sgn, sa, sb] of [[start, l0, -1, s0, s0 + 0.12], [end, l1, 1, s1 - 0.12, s1]]) {
    if (!on) continue;
    bld.quad([P(l, -hy, -hz), P(l, -hy, hz), P(l, hy, hz), P(l, hy, -hz)],
      [uvr(r, sa, 0), uvr(r, sb, 0), uvr(r, sb, 1), uvr(r, sa, 1)], ex.clone().multiplyScalar(sgn));
  }
}

export default function make() {
  const tex = makeTexture();
  const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.74, metalness: 0.15 });
  const group = new THREE.Group();
  group.name = "vehicle lift";

  const XIN = 1.28, D = 0.24, W = 0.17, T = 0.03, LIP = 0.065;
  const PLATE = 0.028;

  // ----- fixed frame: columns, caps, plates, gussets, anchor nuts, cover -----
  const frame = new Builder();
  for (const side of [-1, 1]) {
    const X = a => side * (XIN + a);
    const y0 = PLATE, y1 = TOP - 0.022;
    const face = (p, q, out, r, sa, sb) => frame.quad(
      [V(X(p[0]), y0, p[1]), V(X(q[0]), y0, q[1]), V(X(q[0]), y1, q[1]), V(X(p[0]), y1, p[1])],
      [colUV(r, sa, y0), colUV(r, sb, y0), colUV(r, sb, y1), colUV(r, sa, y1)], out);
    const inward = V(-side, 0, 0), outward = V(side, 0, 0), zp = V(0, 0, 1), zn = V(0, 0, -1);
    const front = side < 0 ? R.colL : R.colR, rear = side < 0 ? R.colR : R.colL;
    // keep print reading the right way round: u runs left to right as seen from outside
    face([0, W], [D, W], zp, front, side < 0 ? 1 : 0, side < 0 ? 0 : 1);
    face([0, -W], [D, -W], zn, rear, side < 0 ? 0 : 1, side < 0 ? 1 : 0);
    face([D, -W], [D, W], outward, R.back, side < 0 ? 0 : 1, side < 0 ? 1 : 0);
    for (const z of [1, -1]) {
      face([0, z * W], [0, z * (W - LIP)], inward, R.lip, 0, 1);
      face([0, z * (W - LIP)], [T, z * (W - LIP)], V(0, 0, -z), R.lip, 0, 1);
      face([T, z * (W - LIP)], [T, z * (W - T)], outward, R.inside, 0, 0.14);
      face([T, z * (W - T)], [D - T, z * (W - T)], V(0, 0, -z), R.inside, 0.02, 0.7);
    }
    face([D - T, -(W - T)], [D - T, W - T], inward, R.inside, 0, 1);
    // cap plate
    const capx = [X(-0.012), X(D + 0.012)].sort((a, c) => a - c);
    prism(frame, [[capx[0], -W - 0.012], [capx[1], -W - 0.012], [capx[1], W + 0.012], [capx[0], W + 0.012]],
      y1, TOP, R.sleeve[0]);

    // base plate
    const px0 = 1.02, px1 = 1.70, hz = 0.46, ch = 0.11;
    const plan = [[px0, -hz + ch], [px0 + ch, -hz], [px1 - ch, -hz], [px1, -hz + ch], [px1, hz - ch], [px1 - ch, hz], [px0 + ch, hz], [px0, hz - ch]]
      .map(([x, z]) => [side * x, z]);
    const k = side < 0 ? 0 : 1;
    const plateUV = (x, z) => uvr(R.plate[k], (x - (side < 0 ? -px1 : px0)) / (px1 - px0), (hz - z) / (2 * hz));
    prism(frame, plan, 0, PLATE, R.rusty, { capUV: plateUV });

    // gussets (share the column paint so the rust climbs them)
    const gus = (base, dir, len, high, r, s) => {
      const n = V(-dir.z, 0, dir.x).multiplyScalar(0.011);
      const a = base.clone(), b = base.clone().addScaledVector(dir, len), c = base.clone().setY(PLATE + high);
      for (const sg of [1, -1]) {
        const pts = [a, b, c].map(p => p.clone().addScaledVector(n, sg));
        frame.tri(pts, [colUV(r, s, PLATE), colUV(r, s + 0.4, PLATE), colUV(r, s, PLATE + high)], n.clone().multiplyScalar(sg));
      }
      frame.quad([b.clone().add(n), b.clone().sub(n), c.clone().sub(n), c.clone().add(n)],
        [colUV(r, s, PLATE), colUV(r, s + 0.1, PLATE), colUV(r, s + 0.1, PLATE + high), colUV(r, s, PLATE + high)],
        dir.clone().add(V(0, 0.7, 0)));
    };
    gus(V(X(D), PLATE, 0), V(side, 0, 0), 0.15, 0.3, R.back, 0.3);
    gus(V(X(D - 0.045), PLATE, W), V(0, 0, 1), 0.19, 0.3, front, 0.45);
    gus(V(X(D - 0.045), PLATE, -W), V(0, 0, -1), 0.19, 0.3, rear, 0.15);

    // anchor nuts
    for (const [nx, nz] of [[1.13, 0.37], [1.60, 0.37], [1.60, -0.37], [1.13, -0.37]]) {
      const h = 0.027, x = side * nx;
      prism(frame, [[x - h, nz - h], [x + h, nz - h], [x + h, nz + h], [x - h, nz + h]], PLATE, PLATE + 0.03, R.steel, { bottom: false });
    }
  }
  // floor cover between the plates
  {
    const sec = [[0.19, 0], [0.14, 0.048], [-0.14, 0.048], [-0.19, 0]]; // [z, y]
    const x0 = -1.06, x1 = 1.06;
    const vAt = [0, 0.2, 0.8, 1];
    for (let i = 0; i < 4; i++) {
      const a = sec[i], c = sec[(i + 1) % 4];
      const out = V(0, (a[1] + c[1]) / 2 - 0.024, (a[0] + c[0]) / 2);
      const va = i === 3 ? 0 : vAt[i], vc = i === 3 ? 1 : vAt[i + 1];
      frame.quad([V(x0, a[1], a[0]), V(x1, a[1], a[0]), V(x1, c[1], c[0]), V(x0, c[1], c[0])],
        [uvr(R.cover, 0, va), uvr(R.cover, 1, va), uvr(R.cover, 1, vc), uvr(R.cover, 0, vc)], out);
    }
    for (const x of [x0, x1])
      frame.quad(sec.map(([z, y]) => V(x, y, z)), sec.map(([z]) => uvr(R.cover, 0.02, z + 0.5)), V(x, 0, 0));
  }
  group.add(frame.mesh(mat, "frame"));

  // ----- carriages and arms -----
  const carriage = (side, y0, arms, label) => {
    const X = a => side * (XIN + a);
    const c = new Builder();
    const k = side < 0 ? 0 : 1, H = 0.55;
    // sleeve wrapping the front of the column
    const plan = [[-0.1, -0.2], [0.12, -0.2], [0.12, -0.172], [0, -0.172], [0, 0.172], [0.12, 0.172], [0.12, 0.2], [-0.1, 0.2]];
    const r = R.sleeve[k];
    const side4 = (p, q, out, sa, sb) => c.quad(
      [V(X(p[0]), y0, p[1]), V(X(q[0]), y0, q[1]), V(X(q[0]), y0 + H, q[1]), V(X(p[0]), y0 + H, p[1])],
      [uvr(r, sa, 0), uvr(r, sb, 0), uvr(r, sb, 1), uvr(r, sa, 1)], out);
    side4(plan[7], plan[0], V(-side, 0, 0), 0, 1);
    side4(plan[0], plan[1], V(0, 0, -1), 0.05, 0.6);
    side4(plan[1], plan[2], V(side, 0, 0), 0.02, 0.1);
    side4(plan[5], plan[6], V(side, 0, 0), 0.02, 0.1);
    side4(plan[6], plan[7], V(0, 0, 1), 0.6, 0.05);
    for (const [y, d] of [[y0 + H, 1], [y0, -1]]) {
      for (const [a0, a1, z0, z1] of [[-0.1, 0, -0.2, 0.2], [0, 0.12, -0.2, -0.172], [0, 0.12, 0.172, 0.2]])
        c.quad([V(X(a0), y, z0), V(X(a1), y, z0), V(X(a1), y, z1), V(X(a0), y, z1)],
          [uvr(r, 0.2, 0.7), uvr(r, 0.4, 0.7), uvr(r, 0.4, 0.95), uvr(r, 0.2, 0.95)], V(0, d, 0));
    }
    // yoke that carries the two pivots
    const yoke = [[-0.1, -0.3], [-0.23, -0.3], [-0.23, 0.3], [-0.1, 0.3]].map(([a, z]) => [X(a), z]);
    const down = y0 <= PLATE, th = down ? 0.012 : 0.045, lift = down ? 0.014 : 0.045;
    prism(c, yoke, y0, y0 + th, r, { skip: [3], bottom: !down });
    group.add(c.mesh(mat, "carriage " + label));

    for (const a of arms) {
      const pivot = V(X(-0.16), y0 + th, a.z * 0.225);
      const ang = a.angle * Math.PI / 180, tilt = (a.tilt || 0) * Math.PI / 180;
      const flat = V(-side * Math.cos(ang), 0, a.z * Math.sin(ang));
      const ex = flat.clone().multiplyScalar(Math.cos(tilt)).add(V(0, -Math.sin(tilt), 0));
      const ez = V(0, 1, 0).cross(flat).normalize().negate();
      const ey = ex.clone().cross(ez).normalize(); if (ey.y < 0) ey.negate();
      const o = pivot.clone().addScaledVector(ey, 0.048);
      const b = new Builder();
      beam(b, o, ex, ey, ez, -0.07, 0.46, 0.048, 0.058, R.arm[a.i]);
      beam(b, o, ex, ey, ez, 0.46, 0.84, 0.036, 0.043, R.tip[a.i], { start: false });
      // pivot pin
      lathe(b, o.clone().addScaledVector(ey, 0.047), ey, [[0.043, 0], [0.043, 0.035]], 6, R.steel);
      // pad screw
      const seat = o.clone().addScaledVector(ex, 0.77).addScaledVector(ey, 0.035);
      if (a.noPad) {
        lathe(b, seat, ey, [[0.05, 0], [0.05, 0.024]], 6, R.steel);
        lathe(b, seat.clone().addScaledVector(ey, 0.023), ey, [[0.031, 0], [0.031, 0.095]], 6, R.screw);
      } else lathe(b, seat, ey, [[0.04, 0], [0.04, lift]], 6, R.screw, { capTop: false });
      group.add(b.mesh(mat, "arm " + label + (a.z > 0 ? " front" : " rear")));
      if (!a.noPad) {
        const p = new Builder();
        lathe(p, seat.clone().addScaledVector(ey, lift), ey, [[0.092, 0], [0.092, 0.045]], 10, R.padSide,
          { capBottom: true, capR: R.padTop, sideRep: 1 });
        group.add(p.mesh(mat, "pad " + label + (a.z > 0 ? " front" : " rear")));
      }
    }
  };
  // left: dropped to the floor, arms splayed and sagging onto the ground
  carriage(-1, PLATE, [{ i: 0, z: 1, angle: 36, tilt: 3.55 }, { i: 1, z: -1, angle: 15, tilt: 3.55 }], "left");
  // right: parked up the column
  carriage(1, 1.18, [{ i: 2, z: 1, angle: 30, noPad: true }, { i: 3, z: -1, angle: 24 }], "right");

  // ----- power unit on the left column -----
  const pu = new Builder();
  const cx = -(XIN + 0.12);
  // tank
  const tk = [[-0.115, W], [0.115, W], [0.115, W + 0.14], [0.08, W + 0.175], [-0.08, W + 0.175], [-0.115, W + 0.14]].map(([x, z]) => [cx + x, z]);
  let run = 0;
  prism(pu, tk, 0.9, 1.17, R.tank, {
    skip: [0],
    sideUV: (a, c, y0, y1) => {
      const s0 = run; run += Math.hypot(c[0] - a[0], c[1] - a[1]) / 0.62; const s1 = run;
      return [uvr(R.tank, s0, 0), uvr(R.tank, s1, 0), uvr(R.tank, s1, 1), uvr(R.tank, s0, 1)];
    },
    capUV: (x, z) => uvr(R.tank, 0.3 + (x - cx), 0.3 + (z - W)),
  });
  // motor
  lathe(pu, V(cx, 1.17, W + 0.092), V(0, 1, 0), [[0.088, 0], [0.088, 0.3], [0.062, 0.345]], 14, R.motor, { capR: R.knob });
  group.add(pu.mesh(mat, "motor and tank"));

  // control lever
  const lv = new Builder();
  const l0 = V(cx + 0.055, 1.03, W + 0.17), ld = V(0.62, 0.6, 0.5).normalize();
  lathe(lv, l0, ld, [[0.013, 0], [0.013, 0.23]], 4, R.steel, { capTop: false });
  lathe(lv, l0.clone().addScaledVector(ld, 0.22), ld, [[0.03, 0], [0.03, 0.06]], 10, R.knob, { capBottom: true });
  group.add(lv.mesh(mat, "lever"));

  // limp hose from the tank down to the floor cover
  const hose = new Builder();
  const path = [V(cx - 0.07, 0.91, 0.25), V(cx - 0.10, 0.72, 0.235), V(cx - 0.13, 0.32, 0.23),
    V(cx - 0.11, 0.07, 0.27), V(cx - 0.04, 0.047, 0.33), V(cx + 0.09, 0.046, 0.34), V(cx + 0.2, 0.046, 0.28)];
  const HR = 0.02, HS = 3;
  const rings = path.map((p, i) => {
    const tan = path[Math.min(i + 1, path.length - 1)].clone().sub(path[Math.max(i - 1, 0)]).normalize();
    const u = V(0, 0, 1).cross(tan).normalize(), v = tan.clone().cross(u);
    return Array.from({ length: HS }, (_, k) => {
      const a = k / HS * Math.PI * 2;
      const n = u.clone().multiplyScalar(Math.cos(a)).addScaledVector(v, Math.sin(a));
      return { p: p.clone().addScaledVector(n, HR), n };
    });
  });
  for (let i = 0; i < path.length - 1; i++) for (let k = 0; k < HS; k++) {
    const q = [rings[i][k], rings[i][(k + 1) % HS], rings[i + 1][(k + 1) % HS], rings[i + 1][k]];
    hose.quad(q.map(e => e.p), [uvr(R.hose, i / 6, k / HS), uvr(R.hose, i / 6, (k + 1) / HS), uvr(R.hose, (i + 1) / 6, (k + 1) / HS), uvr(R.hose, (i + 1) / 6, k / HS)],
      q[0].n.clone().add(q[1].n), q.map(e => e.n));
  }
  group.add(hose.mesh(mat, "hose"));

  group.rotation.y = 15 * Math.PI / 180;
  return group;
}
