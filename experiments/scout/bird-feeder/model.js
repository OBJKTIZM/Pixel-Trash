// Bird feeder, found as junk in an overgrown yard. Built facing +Z (a panel), then turned a little.
import * as THREE from "three";

const S = 512;
// atlas areas, in pixels
const A = {
  roofF: [2, 2, 252, 164],
  floor: [262, 2, 208, 208],
  roofB: [2, 174, 176, 114],
  panelF: [2, 296, 132, 212],
  end: [186, 214, 122, 270],
  panelB: [314, 216, 100, 160],
  side: [314, 386, 194, 30],
  lip: [314, 422, 194, 24],
  rod: [314, 452, 194, 20],
  redEdge: [314, 478, 90, 24],
  seed: [410, 478, 62, 30],
  wire: [478, 478, 30, 24],
};

// ---------- noise ----------
const hash = (x, y, s = 0) => {
  let h = (x * 374761393 + y * 668265263 + s * 2246822519) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
};
const noise = (x, y, s = 0) => {
  const xi = Math.floor(x), yi = Math.floor(y);
  let fx = x - xi, fy = y - yi;
  fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
  const a = hash(xi, yi, s), b = hash(xi + 1, yi, s), c = hash(xi, yi + 1, s), d = hash(xi + 1, yi + 1, s);
  return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
};
let seedN = 71;
const rnd = () => ((seedN = (seedN * 16807) % 2147483647) - 1) / 2147483646;
const rr = (a, b) => a + (b - a) * rnd();
const smooth = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const hex = (h) => [(h >> 16) & 255, (h >> 8) & 255, h & 255];
const rgba = (h, a) => `rgba(${hex(h).join(",")},${a})`;

function paintTexture() {
  const cv = document.createElement("canvas");
  cv.width = cv.height = S;
  const g = cv.getContext("2d");
  g.fillStyle = "#6c6357";
  g.fillRect(0, 0, S, S);

  // base coat: grain along one axis, fine tooth and a slow unevenness
  const base = ([x0, y0, w, h], col, { dir = "v", grain = 0.13, slow = 0.14, fine = 0.07, seed = 1 } = {}) => {
    const pad = 3;
    const X = Math.max(0, x0 - pad), Y = Math.max(0, y0 - pad);
    const W = Math.min(S, x0 + w + pad) - X, H = Math.min(S, y0 + h + pad) - Y;
    const img = g.createImageData(W, H);
    const c = hex(col);
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
      const x = X + i, y = Y + j;
      const along = dir === "v" ? y : x, across = dir === "v" ? x : y;
      const st = dir === "none" ? 0.5 : noise(across / 1.7, along / 26, seed) * 0.65 + noise(across / 4.5, along / 60, seed + 3) * 0.35;
      const f = 1 + (st - 0.5) * grain * 1.6 + (noise(x / 34, y / 34, seed + 7) - 0.5) * slow + (noise(x / 1.6, y / 1.6, seed + 9) - 0.5) * fine;
      const k = (j * W + i) * 4;
      img.data[k] = c[0] * f; img.data[k + 1] = c[1] * f; img.data[k + 2] = c[2] * f; img.data[k + 3] = 255;
    }
    g.putImageData(img, X, Y);
  };

  const clip = ([x, y, w, h], fn) => {
    g.save(); g.beginPath(); g.rect(x - 3, y - 3, w + 6, h + 6); g.clip();
    g.translate(x, y); fn(w, h); g.restore();
  };
  const dab = (x, y, r, col, a) => {
    const gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, rgba(col, a)); gr.addColorStop(1, rgba(col, 0));
    g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2);
  };
  // a stroke that thins to nothing
  const taper = (pts, w0, col, a) => {
    const n = 40;
    const at = (t) => {
      const f = t * (pts.length - 1), i = Math.min(pts.length - 2, Math.floor(f)), u = f - i;
      return [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * u, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * u];
    };
    g.lineCap = "round"; g.strokeStyle = rgba(col, a);
    for (let i = 0; i < n; i++) {
      const p = at(i / n), q = at((i + 1) / n);
      g.lineWidth = Math.max(0.25, w0 * (1 - i / n));
      g.beginPath(); g.moveTo(...p); g.lineTo(...q); g.stroke();
    }
  };

  // ---- roof: faded brick red, boards running down the slope ----
  const red = 0x5f342f;
  base(A.roofF, red, { grain: 0.15, seed: 11 });
  base(A.roofB, red, { grain: 0.15, seed: 12 });
  base(A.redEdge, 0x533a35, { dir: "h", seed: 13 });
  const groove = (x, h) => {
    g.fillStyle = rgba(0x2c1a16, 0.3); g.fillRect(x - 2.5, -3, 5, h + 6);
    g.fillStyle = rgba(0x2a1915, 0.75); g.fillRect(x - 1.2, -3, 2.2, h + 6);
    g.fillStyle = rgba(0x8f7d72, 0.4); g.fillRect(x + 1.4, -3, 1.4, h + 6);
  };
  clip(A.roofF, (w, h) => { groove(w * 0.25, h); groove(w * 0.5, h); });
  clip(A.roofB, (w, h) => { groove(w * 0.25, h); groove(w * 0.5, h); groove(w * 0.75, h); });
  // the old paint has faded: one even grey veil, then it gives way to bare grey wood at the eaves
  for (const [area, seed] of [[A.roofF, 14], [A.roofB, 15]]) {
    const [x0, y0, w, h] = area;
    const img = g.getImageData(x0 - 2, y0 - 2, w + 4, h + 4);
    const bare = hex(0x6b6255), veil = hex(0x584b46);
    const mm = h / 137; // pixels to the mm down the slope
    for (let j = 0; j < h + 4; j++) for (let i = 0; i < w + 4; i++) {
      const up = (h + 2 - j) / mm;
      const reach = 17 + (noise(i / 26, 2, seed) - 0.5) * 16 + (noise(i / 5, j / 16, seed + 1) - 0.5) * 12;
      const a = 0.9 * smooth(reach + 9, reach - 13, up);
      const f = 1 + (noise(i / 1.7, j / 22, seed + 2) - 0.5) * 0.15;
      const k = (j * (w + 4) + i) * 4;
      for (let c = 0; c < 3; c++) {
        const faded = img.data[k + c] * 0.72 + veil[c] * 0.28;
        img.data[k + c] = faded * (1 - a) + bare[c] * f * a;
      }
    }
    g.putImageData(img, x0 - 2, y0 - 2);
  }
  // the split in the slipped board (its notch is modelled; this carries the crack on up)
  clip(A.roofF, (w, h) => {
    const x = ((0.081 + 0.108) / 0.216) * w;
    const crack = [[x, h + 2], [x - 1.5, h * 0.72], [x + 1, h * 0.52], [x - 0.5, h * 0.24]];
    taper(crack.map(([a, b]) => [a + 1.6, b]), 2.6, 0x93806c, 0.55);
    taper(crack, 5, 0x2b1d18, 0.95);
  });

  // ---- grey weathered wood ----
  const grey = 0x716759;
  base(A.end, grey, { grain: 0.15, seed: 21 });
  base(A.side, grey, { dir: "h", grain: 0.16, seed: 22 });
  base(A.lip, 0x7a7062, { dir: "h", grain: 0.15, seed: 23 });
  base(A.rod, 0x6a5e4f, { dir: "h", grain: 0.2, seed: 24 });
  clip(A.end, (w, h) => {
    for (let i = 0; i < 16; i++) { // long fine grain lines
      const x = rr(4, w - 4), y = rr(-20, h - 40), l = rr(50, 150);
      taper([[x, y], [x + rr(-2, 2), y + l * 0.5], [x + rr(-2, 2), y + l]], 1.3, 0x3f382f, 0.4);
    }
    // paler at the ends
    for (const [y0, y1] of [[h, h - 40], [0, 34]]) {
      const gr = g.createLinearGradient(0, y0, 0, y1);
      gr.addColorStop(0, rgba(0xa79c89, 0.35)); gr.addColorStop(1, rgba(0xa79c89, 0));
      g.fillStyle = gr; g.fillRect(-3, Math.min(y0, y1) - 3, w + 6, Math.abs(y0 - y1) + 6);
    }
    // two splits that follow the grain
    taper([[w * 0.32, h + 2], [w * 0.34, h - 30], [w * 0.31, h - 72]], 3.4, 0x2e2820, 0.9);
    taper([[w * 0.62, 4], [w * 0.6, 40], [w * 0.62, 66]], 2.6, 0x2e2820, 0.8);
    // screws
    for (const [x, y] of [[w * 0.5, h * 0.2], [w * 0.2, h - 24], [w * 0.8, h - 24]]) {
      dab(x, y + 1, 8, 0x2f2922, 0.55);
      g.fillStyle = "#57544d"; g.beginPath(); g.arc(x, y, 3.4, 0, 7); g.fill();
      g.strokeStyle = "#35312b"; g.lineWidth = 1.2; g.beginPath(); g.moveTo(x - 2.4, y - 1.4); g.lineTo(x + 2.4, y + 1.4); g.stroke();
    }
  });
  clip(A.side, (w, h) => {
    for (let i = 0; i < 9; i++) { const x = rr(0, w), y = rr(5, h - 5); taper([[x, y], [x + rr(30, 70), y + rr(-1, 1)]], 1.3, 0x3a332a, 0.55); }
    const gr = g.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, rgba(0xb0a593, 0.25)); gr.addColorStop(0.2, rgba(0xb0a593, 0)); gr.addColorStop(1, rgba(0x2f2a22, 0.3));
    g.fillStyle = gr; g.fillRect(-3, -3, w + 6, h + 6);
  });

  // ---- panels: cloudy old-paper plastic ----
  const paper = 0x989079;
  const panel = (area, cracked, seed) => {
    base(area, paper, { dir: "none", slow: 0.07, fine: 0.045, seed });
    clip(area, (w, h) => {
      const k = w / 132;
      // one even film of grime rising from the lower edge
      const img = g.getImageData(area[0], area[1], area[2], area[3]);
      const gc = hex(0x3f3a2b);
      for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
        const up = (h - j) / k; // about mm above the tray
        const top = 108 + (noise(i / 30, 1, seed + 2) - 0.5) * 14;
        const al = 0.9 * smooth(top, 30, up), p = (j * area[2] + i) * 4;
        for (let c = 0; c < 3; c++) img.data[p + c] = img.data[p + c] * (1 - al) + gc[c] * al;
      }
      g.putImageData(img, area[0], area[1]);
      // shade where the panel sits in its slots and under the roof
      for (const [x0, x1] of [[0, 9], [w, w - 9]]) {
        const gr = g.createLinearGradient(x0, 0, x1, 0);
        gr.addColorStop(0, rgba(0x3a3428, 0.5)); gr.addColorStop(1, rgba(0x3a3428, 0));
        g.fillStyle = gr; g.fillRect(Math.min(x0, x1) - 3, -3, 15, h + 6);
      }
      const gr = g.createLinearGradient(0, 0, 0, h * 0.26);
      gr.addColorStop(0, rgba(0x3a3428, 0.45)); gr.addColorStop(1, rgba(0x3a3428, 0));
      g.fillStyle = gr; g.fillRect(-3, -3, w + 6, h * 0.26 + 3);
      // one soft upright sheen
      const sh = g.createLinearGradient(w * 0.56, 0, w * 0.82, 0);
      sh.addColorStop(0, rgba(0xcfc8b2, 0)); sh.addColorStop(0.5, rgba(0xcfc8b2, 0.17)); sh.addColorStop(1, rgba(0xcfc8b2, 0));
      g.fillStyle = sh; g.fillRect(w * 0.56, h * 0.1, w * 0.26, h * 0.6);
      if (cracked) {
        const P = (x, y) => [((x + 0.066) / 0.132) * w, ((0.255 - y) / 0.243) * h];
        const main = [P(-0.03, 0.084), P(-0.016, 0.108), P(-0.012, 0.13), P(0.006, 0.156), P(0.012, 0.19)];
        taper(main.map(([x, y]) => [x + 1.3, y + 0.5]), 1.1, 0xbdb59e, 0.45);
        taper(main, 2.6, 0x352f23, 0.95);
        taper([P(-0.012, 0.13), P(0.01, 0.136), P(0.028, 0.15)], 1.6, 0x352f23, 0.85);
      }
    });
  };
  panel(A.panelF, true, 31);
  panel(A.panelB, false, 41);

  // ---- tray floor with its crust of husks ----
  base(A.floor, 0x655a4b, { dir: "h", grain: 0.2, seed: 51 });
  clip(A.floor, (w, h) => {
    // where the crust lies: front, the front corners and the right side; the back left stays bare
    const heaps = [[0.74, 0.88, 62], [0.14, 0.86, 48], [0.92, 0.6, 44], [0.45, 0.93, 36], [0.06, 0.55, 24], [0.9, 0.1, 30]];
    const cover = (x, y) => {
      let v = 0;
      for (const [hx, hy, r] of heaps) v = Math.max(v, 1 - Math.hypot(x - hx * w, y - hy * h) / r);
      return v + (noise(x / 13, y / 13, 52) - 0.5) * 0.55 + (noise(x / 4, y / 4, 53) - 0.5) * 0.25;
    };
    for (let i = 0; i < 2600; i++) {
      const x = rr(0, w), y = rr(0, h);
      if (cover(x, y) > 0.12) dab(x, y, rr(3, 7), rnd() < 0.5 ? 0x3f382d : 0x6e6350, 0.38);
    }
    const husk = [0x6e6350, 0x6e6350, 0x7d735f, 0x8a8170, 0x342e25, 0x4a4235, 0x5f5544];
    for (let i = 0; i < 1900; i++) {
      const x = rr(0, w), y = rr(0, h), c = cover(x, y);
      if (c < 0.08 || rnd() > c * 1.8) continue;
      const a = rr(0, Math.PI), l = rr(2, 4);
      g.save(); g.translate(x, y); g.rotate(a);
      g.fillStyle = rgba(0x211b12, 0.45); g.beginPath(); g.ellipse(0.5, 1, l, l * 0.45, 0, 0, 7); g.fill();
      g.fillStyle = rgba(husk[(rnd() * husk.length) | 0], 0.95); g.beginPath(); g.ellipse(0, 0, l, l * 0.45, 0, 0, 7); g.fill();
      g.restore();
    }
    // shade in the corners under the lip
    for (const [x0, y0, x1, y1] of [[0, 0, 14, 0], [w, 0, w - 14, 0], [0, 0, 0, 14], [0, h, 0, h - 14]]) {
      const gr = g.createLinearGradient(x0, y0, x1, y1);
      gr.addColorStop(0, rgba(0x231d14, 0.4)); gr.addColorStop(1, rgba(0x231d14, 0));
      g.fillStyle = gr; g.fillRect(-3, -3, w + 6, h + 6);
    }
  });

  // ---- old seed inside ----
  base(A.seed, 0x4a4235, { dir: "none", slow: 0.2, seed: 61 });
  clip(A.seed, (w, h) => {
    const cols = [0x6e6350, 0x6e6350, 0x857c6a, 0x342e25, 0x5a5142, 0x7a705c];
    for (let i = 0; i < 260; i++) {
      const x = rr(0, w), y = rr(0, h), a = rr(0, 3.14), l = rr(2, 3.6);
      g.save(); g.translate(x, y); g.rotate(a);
      g.fillStyle = rgba(0x20180e, 0.5); g.beginPath(); g.ellipse(0.5, 0.9, l, l * 0.55, 0, 0, 7); g.fill();
      g.fillStyle = rgba(cols[(rnd() * cols.length) | 0], 1); g.beginPath(); g.ellipse(0, 0, l, l * 0.55, 0, 0, 7); g.fill();
      g.restore();
    }
  });

  // ---- galvanised wire ----
  base(A.wire, 0x777973, { dir: "h", grain: 0.12, seed: 63 });

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

// ---------- geometry ----------
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const uv = (area, s, t) => {
  const [x, y, w, h] = A[area];
  return [(x + Math.min(1, Math.max(0, s)) * w) / S, 1 - (y + Math.min(1, Math.max(0, t)) * h) / S];
};

class Part {
  constructor() { this.p = []; this.n = []; this.u = []; this.c = []; }
  tri(a, b, c, ua, ub, uc, k = 1, na, nb, nc) {
    if (!na) na = nb = nc = new THREE.Vector3().subVectors(b, a).cross(new THREE.Vector3().subVectors(c, a)).normalize();
    for (const [v, t, n] of [[a, ua, na], [b, ub, nb], [c, uc, nc]]) {
      this.p.push(v.x, v.y, v.z); this.n.push(n.x, n.y, n.z); this.u.push(...t); this.c.push(k, k, k);
    }
  }
  quad(q, t, k) { this.tri(q[0], q[1], q[2], t[0], t[1], t[2], k); this.tri(q[0], q[2], q[3], t[0], t[2], t[3], k); }
  // a quad with the whole (or part) of an atlas area, corners given bottom-left, bottom-right, top-right, top-left
  face(q, area, k = 1, s0 = 0, s1 = 1, t0 = 0, t1 = 1) {
    this.quad(q, [uv(area, s0, t1), uv(area, s1, t1), uv(area, s1, t0), uv(area, s0, t0)], k);
  }
  mesh(mat, name) {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(this.u, 2));
    g.setAttribute("color", new THREE.Float32BufferAttribute(this.c, 3));
    const m = new THREE.Mesh(g, mat);
    m.name = name; m.castShadow = m.receiveShadow = true;
    return m;
  }
}

export default function make() {
  const tex = paintTexture();
  const mat = new THREE.MeshStandardMaterial({ map: tex, vertexColors: true, roughness: 0.88, metalness: 0 });
  const steel = new THREE.MeshStandardMaterial({ map: tex, vertexColors: true, roughness: 0.62, metalness: 0.35 });

  const W = 0.115, w = 0.104, yF = 0.012, yL = 0.036;
  const body = new Part();

  // ---- tray: floor, raised lip, underside ----
  const sq = (h, y) => [V(-h, y, h), V(h, y, h), V(h, y, -h), V(-h, y, -h)];
  const o0 = sq(W, 0), o1 = sq(W, yL), i1 = sq(w, yL), i0 = sq(w, yF);
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4;
    body.face([o0[i], o0[j], o1[j], o1[i]], "side", i % 2 ? 0.92 : 1);
    body.face([o1[i], o1[j], i1[j], i1[i]], "lip", i % 2 ? 0.93 : 1.02);
    body.face([i1[j], i1[i], i0[i], i0[j]], "side", 0.72);
  }
  const fl = (v) => uv("floor", (v.x + w) / (2 * w), (v.z + w) / (2 * w));
  body.quad(i0, i0.map(fl));
  const bot = [o0[3], o0[2], o0[1], o0[0]];
  body.face(bot, "side", 0.7);

  // low crust heaps, painted from above like the floor so they have no outline
  for (const [cx, cz, rx, rz, hh] of [[0.052, 0.085, 0.036, 0.018, 0.009], [-0.072, 0.084, 0.028, 0.019, 0.007], [0.094, 0.028, 0.0095, 0.03, 0.007]]) {
    const top = V(cx, yF + hh, cz);
    const ring = [];
    for (let i = 0; i < 7; i++) {
      const a = (-i / 7) * Math.PI * 2, r = 0.82 + 0.3 * hash(i, 3, Math.round(cx * 1000));
      ring.push(V(Math.min(w, cx + Math.cos(a) * rx * r), yF + 0.0002, Math.min(w, cz + Math.sin(a) * rz * r)));
    }
    for (let i = 0; i < 7; i++) {
      const a = ring[i], b = ring[(i + 1) % 7];
      body.tri(top, a, b, fl(top), fl(a), fl(b));
    }
  }

  // ---- the two wooden ends ----
  const Ru = 0.3, pitch = (40 * Math.PI) / 180, cs = Math.cos(pitch), sn = Math.sin(pitch);
  const zE = 0.066, yE = Ru - zE * (sn / cs);
  for (const sx of [-1, 1]) {
    const prof = [[-zE, yF], [zE, yF], [zE, yE], [0, Ru], [-zE, yE]]; // z, y
    const at = (x) => prof.map(([z, y]) => V(x, y, z));
    const out = at(sx * 0.083), inn = at(sx * 0.064);
    const t = prof.map(([z, y]) => uv("end", (-sx * z + zE) / (2 * zE), (Ru - y) / (Ru - yF)));
    for (let i = 1; i < 4; i++) {
      const [a, b, c] = sx < 0 ? [0, i, i + 1] : [0, i + 1, i];
      body.tri(out[a], out[b], out[c], t[a], t[b], t[c], sx < 0 ? 0.96 : 1);
      body.tri(inn[a], inn[c], inn[b], t[a], t[c], t[b], 0.5);
    }
    for (let i = 1; i < 5; i++) { // edges; the foot is on the floor
      const j = (i + 1) % 5;
      const q = sx < 0 ? [out[j], out[i], inn[i], inn[j]] : [out[i], out[j], inn[j], inn[i]];
      body.face(q, "side", i === 2 || i === 3 ? 0.75 : 1.04, 0.05 * i, 0.05 * i + 0.6);
    }
  }

  // ---- panels ----
  const pTop = 0.255, x1 = 0.065;
  const puv = (area) => ([x, y]) => uv(area, (x + 0.066) / 0.132, (pTop - y) / (pTop - yF));
  // front panel, lower left corner gone
  const brk = [[-x1, 0.13], [-0.043, 0.11], [-0.03, 0.084], [-0.028, 0.056], [-0.006, 0.041], [0.008, yF]];
  const poly = [...brk, [x1, yF], [x1, pTop], [-x1, pTop]];
  const tris = THREE.ShapeUtils.triangulateShape(poly.map(([x, y]) => new THREE.Vector2(x, y)), []);
  const zo = 0.0545, zi = 0.0515;
  for (let [a, b, c] of tris) {
    const [pa, pb, pc] = [poly[a], poly[b], poly[c]];
    if ((pb[0] - pa[0]) * (pc[1] - pa[1]) - (pb[1] - pa[1]) * (pc[0] - pa[0]) < 0) [b, c] = [c, b];
    const q = [a, b, c].map((i) => poly[i]);
    const t = q.map(puv("panelF"));
    body.tri(V(...q[0], zo), V(...q[1], zo), V(...q[2], zo), ...t);
    body.tri(V(...q[0], zi), V(...q[2], zi), V(...q[1], zi), t[0], t[2], t[1], 0.55);
  }
  for (let i = 0; i < brk.length - 1; i++) { // the 3 mm wall at the break
    const a = brk[i], b = brk[i + 1], f = puv("panelF");
    body.quad([V(...a, zi), V(...b, zi), V(...b, zo), V(...a, zo)], [f(a), f(b), f(b), f(a)], 1.12);
  }
  body.face([V(x1, yF, -zo), V(-x1, yF, -zo), V(-x1, pTop, -zo), V(x1, pTop, -zo)], "panelB", 1);
  body.face([V(-x1, yF, -zi), V(x1, yF, -zi), V(x1, pTop, -zi), V(-x1, pTop, -zi)], "panelB", 0.55);

  // ---- old seed inside ----
  const gx = [-x1, -0.022, x1], gz = [0.0505, 0.0, -zi];
  const gh = [[0.05, 0.058, 0.082], [0.066, 0.082, 0.09], [0.064, 0.072, 0.076]];
  const G = (i, j) => V(gx[i], gh[j][i], gz[j]);
  const su = (i, j) => uv("seed", i / 2, j / 2);
  for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++)
    body.quad([G(i, j), G(i + 1, j), G(i + 1, j + 1), G(i, j + 1)], [su(i, j), su(i + 1, j), su(i + 1, j + 1), su(i, j + 1)], 0.8);
  for (let i = 0; i < 2; i++)
    body.face([V(gx[i], yF, gz[0]), V(gx[i + 1], yF, gz[0]), G(i + 1, 0), G(i, 0)], "seed", 0.7, i / 2, (i + 1) / 2);

  // ---- roof ----
  const th = 0.013, RW = 0.108, L = 0.137;
  // point on a slope: across x, d down from the ridge, n out from the underside
  const R = (side, x, d, n) => V(x, Ru - d * sn + n * cs, side * (d * cs + n * sn));
  const roofUV = (area, x, d) => uv(area, (x + RW) / (2 * RW), d / L);
  const slab = (side, x0, xe, area) => {
    // mitred at the ridge
    const P = (x, top, eave) => (eave ? R(side, x, L, top ? th : 0) : V(x, Ru + (top ? th / cs : 0), 0));
    const [l, r] = side > 0 ? [x0, xe] : [xe, x0];
    const a = P(l, 1, 1), b = P(r, 1, 1), c = P(r, 1, 0), d = P(l, 1, 0);
    body.quad([a, b, c, d], [roofUV(area, l, L), roofUV(area, r, L), roofUV(area, r, 0), roofUV(area, l, 0)]);
    const e = P(l, 0, 1), f = P(r, 0, 1), h = P(r, 0, 0), k = P(l, 0, 0);
    body.face([k, h, f, e], "side", 0.62);
    body.face([e, f, b, a], "side", 0.86);
    body.face([f, h, c, b], "redEdge", 0.85);
    body.face([k, e, a, d], "redEdge", 0.85);
  };
  slab(1, -RW, 0.0535, "roofF");
  slab(-1, -RW, RW, "roofB");
  // the back boards' ridge edge, bared where the split board has slid
  body.face([V(0.0535, Ru, 0), V(RW, Ru, 0), V(RW, Ru + th / cs, 0), V(0.0535, Ru + th / cs, 0)], "side", 0.5);

  // the split board, slid down and askew
  {
    const x0 = 0.0555, xe = RW, xm = 0.081, d0 = 0.004;
    const out = [[x0, d0], [x0, L], [xm - 0.0019, L], [xm - 0.0004, L - 0.034], [xm + 0.0021, L], [xe, L], [xe, d0]]; // x, d
    const slide = 0.033, turn = -0.075, cx = (x0 + xe) / 2, cd = (d0 + L) / 2;
    const mv = ([x, d], n) => {
      const dx = x - cx, dd = d - cd;
      return R(1, cx + dx * Math.cos(turn) - dd * Math.sin(turn), cd + slide + dx * Math.sin(turn) + dd * Math.cos(turn), n);
    };
    const top = out.map((p) => mv(p, th + 0.0006)), und = out.map((p) => mv(p, 0.0006));
    const t = out.map(([x, d]) => roofUV("roofF", x, d));
    const idx = THREE.ShapeUtils.triangulateShape(out.map(([x, d]) => new THREE.Vector2(x, -d)), []);
    for (let [a, b, c] of idx) {
      const n = new THREE.Vector3().subVectors(top[b], top[a]).cross(new THREE.Vector3().subVectors(top[c], top[a]));
      if (n.y < 0) [b, c] = [c, b];
      body.tri(top[a], top[b], top[c], t[a], t[b], t[c]);
      body.tri(und[a], und[c], und[b], uv("side", 0.2, 0.2), uv("side", 0.6, 0.8), uv("side", 0.6, 0.2), 0.6);
    }
    for (let i = 0; i < out.length; i++) {
      const j = (i + 1) % out.length;
      const split = i === 2 || i === 3;
      const foot = i === 1 || i === 4;
      body.face([und[i], und[j], top[j], top[i]], split || foot ? "side" : "redEdge", split ? 0.8 : foot ? 0.86 : 0.9);
    }
  }

  // ---- ridge cap ----
  {
    const capD = 0.024, ct = 0.008, X = RW;
    const sec = [R(1, 0, capD, th), R(1, 0, capD, th + ct), V(0, Ru + (th + ct) / cs, 0), R(-1, 0, capD, th + ct), R(-1, 0, capD, th)];
    const valley = V(0, Ru + th / cs, 0);
    const at = (v, x) => V(x, v.y, v.z);
    for (let i = 0; i < 4; i++) {
      const a = sec[i], b = sec[i + 1];
      body.face([at(a, -X), at(a, X), at(b, X), at(b, -X)], "redEdge", i === 0 || i === 3 ? 0.8 : i === 1 ? 1.06 : 0.96);
    }
    // underside where the slipped board has left the cap bare
    body.face([at(valley, 0.0535), at(valley, X), at(sec[0], X), at(sec[0], 0.0535)], "side", 0.5);
    for (const s of [-1, 1]) {
      const pts = [valley, ...sec].map((v) => at(v, s * X));
      for (const [a, b, c] of [[0, 1, 2], [0, 2, 3], [0, 3, 4], [0, 4, 5]]) {
        const q = s > 0 ? [a, c, b] : [a, b, c];
        body.tri(...q.map((i) => pts[i]), uv("redEdge", 0.1, 0.1), uv("redEdge", 0.5, 0.9), uv("redEdge", 0.9, 0.2), 0.85);
      }
    }
  }

  // ---- perches on little blocks ----
  const tube = (part, pts, r, sides, area, k = 1, caps = false) => {
    const rings = [];
    let nrm = null;
    for (let i = 0; i < pts.length; i++) {
      const tan = new THREE.Vector3().subVectors(pts[Math.min(i + 1, pts.length - 1)], pts[Math.max(i - 1, 0)]).normalize();
      if (!nrm) nrm = Math.abs(tan.y) < 0.9 ? V(0, 1, 0) : V(1, 0, 0);
      nrm = nrm.clone().addScaledVector(tan, -nrm.dot(tan)).normalize();
      const bi = new THREE.Vector3().crossVectors(tan, nrm);
      const ring = [];
      for (let s = 0; s < sides; s++) {
        const a = (s / sides) * Math.PI * 2;
        const n = nrm.clone().multiplyScalar(Math.cos(a)).addScaledVector(bi, Math.sin(a));
        ring.push({ p: pts[i].clone().addScaledVector(n, r), n });
      }
      rings.push(ring);
    }
    for (let i = 0; i < pts.length - 1; i++) for (let s = 0; s < sides; s++) {
      const a = rings[i][s], b = rings[i][(s + 1) % sides], c = rings[i + 1][(s + 1) % sides], d = rings[i + 1][s];
      const t = (ii, ss) => uv(area, ii / (pts.length - 1), ss / sides);
      part.tri(a.p, b.p, c.p, t(i, s), t(i, s + 1), t(i + 1, s + 1), k, a.n, b.n, c.n);
      part.tri(a.p, c.p, d.p, t(i, s), t(i + 1, s + 1), t(i + 1, s), k, a.n, c.n, d.n);
    }
    if (caps) for (const [ring, flip] of [[rings[0], true], [rings[pts.length - 1], false]]) {
      for (let s = 1; s < sides - 1; s++) {
        const q = flip ? [ring[0], ring[s + 1], ring[s]] : [ring[0], ring[s], ring[s + 1]];
        part.tri(q[0].p, q[1].p, q[2].p, uv("lip", 0.05, 0.1), uv("lip", 0.09, 0.9), uv("lip", 0.13, 0.3), 1.08);
      }
    }
  };
  for (const s of [-1, 1]) {
    const z = s * 0.109;
    tube(body, [V(-0.108, 0.056, z), V(0.108, 0.056, z)], 0.0068, 6, "rod", 1, true);
    for (const x of [-0.084, 0.084]) {
      const h = 0.0065, y0 = yL, y1 = 0.053;
      const b = [V(x - h, y0, z + h), V(x + h, y0, z + h), V(x + h, y0, z - h), V(x - h, y0, z - h)];
      for (let i = 0; i < 4; i++) {
        const j = (i + 1) % 4;
        body.face([b[i], b[j], V(b[j].x, y1, b[j].z), V(b[i].x, y1, b[i].z)], "side", 0.88, 0.1, 0.18);
      }
    }
  }

  // ---- the hanging wire, fallen over the front of the roof ----
  const wire = new Part();
  {
    const r = 0.0029;
    // over the cap, then easing down off its edge onto the boards
    const surf = (z) => Ru + th / cs + (0.008 / cs) * (1 - smooth(0.033, 0.047, Math.abs(z))) - Math.abs(z) * (sn / cs) + r / cs;
    const way = [[-0.05, 0.004], [-0.062, 0.018], [-0.072, 0.045], [-0.07, 0.074], [-0.054, 0.096], [-0.026, 0.106], [0.002, 0.1], [0.022, 0.08], [0.031, 0.053], [0.036, 0.024], [0.042, 0.004]];
    const c = new THREE.CatmullRomCurve3(way.map(([x, z]) => V(x, 0, z)), false, "centripetal");
    const pts = c.getSpacedPoints(20).map((p) => V(p.x, surf(p.z), p.z));
    pts[0].y -= 0.006; pts[pts.length - 1].y -= 0.006; // into the wood
    tube(wire, pts, r, 4, "wire", 1.05);
  }

  const turned = new THREE.Group();
  turned.add(body.mesh(mat, "feeder"), wire.mesh(steel, "wire"));
  turned.rotation.y = 0.27;
  const root = new THREE.Group();
  root.name = "bird feeder";
  root.add(turned);
  return root;
}
