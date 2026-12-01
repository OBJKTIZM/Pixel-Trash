/* Four ground materials drawn in code: dirt, gravel, asphalt and sand. Shared by the b11 cards.

   makeGround(kind, { size, wrap, odd, seed }) -> { canvases: { color, normal, rough, lit }, seam, uneven }
     size  pixels along one side. A tile is always TILE metres wide.
     wrap  true: everything drawn over one edge continues at the opposite edge. false: it is simply cut off.
     odd   adds one thing that stands out, so a repeated tile is easy to spot.
     lit   the color with the relief shaded in, for flat pictures. The 3D material uses the other three. */
import * as THREE from "three";
import { rng } from "./pilotb-booth.js";

export const TILE = 0.5;
export const KINDS = ["dirt", "gravel", "asphalt", "sand"];

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const step = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

/* Adds gradient noise with `cells` cells across the tile. Wrapped, the last cell meets the first one. */
function addNoise(out, N, cells, amount, seed, wrap, stretch = 1) {
  const rnd = rng(seed * 7919 + cells * 131), cy = Math.max(1, Math.round(cells * stretch)), W = cells + 1, H = cy + 1;
  const gx = new Float32Array(W * H), gy = new Float32Array(W * H);
  for (let i = 0; i < W * H; i++) { const a = rnd() * Math.PI * 2; gx[i] = Math.cos(a); gy[i] = Math.sin(a); }
  if (wrap) for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const k = j * W + i, q = (j % cy) * W + (i % cells); gx[k] = gx[q]; gy[k] = gy[q]; }
  for (let y = 0, p = 0; y < N; y++) {
    const v = ((y + 0.5) / N) * cy, j = Math.floor(v), f = v - j, t = f * f * f * (f * (f * 6 - 15) + 10);
    for (let x = 0; x < N; x++, p++) {
      const u = ((x + 0.5) / N) * cells, i = Math.floor(u), e = u - i, s = e * e * e * (e * (e * 6 - 15) + 10), k = j * W + i;
      const a = gx[k] * e + gy[k] * f, b = gx[k + 1] * (e - 1) + gy[k + 1] * f;
      const c = gx[k + W] * e + gy[k + W] * (f - 1), d = gx[k + W + 1] * (e - 1) + gy[k + W + 1] * (f - 1);
      const top = a + (b - a) * s, low = c + (d - c) * s;
      out[p] += (top + (low - top) * t) * 1.5 * amount;
    }
  }
  return out;
}
function cloud(N, from, octaves, seed, wrap, gain = 0.5, stretch = 1) {
  const out = new Float32Array(N * N);
  let a = 1, cells = from;
  for (let o = 0; o < octaves && cells * 1.5 < N; o++) { addNoise(out, N, cells, a, seed + o * 17, wrap, stretch); a *= gain; cells *= 2; }
  return out;
}

/* Presses a stone into the height map. Its top is cut by flat facets, or rounded.
   set(p, h, light) is called for every pixel where the stone is the highest thing. */
function stone(height, N, wrap, { x, y, r, tall, base, rnd, round, set, wide }) {
  const turn = rnd() * 6.3, squash = wide || 0.62 + rnd() * 0.38, c = Math.cos(turn), s = Math.sin(turn);
  const facets = [];
  if (!round) {
    const n = 5 + Math.floor(rnd() * 4);
    for (let k = 0; k < n; k++) { const a = ((k + rnd() * 0.7) / n) * Math.PI * 2, steep = 0.9 + rnd() * 1.6; facets.push([Math.cos(a) * steep, Math.sin(a) * steep, steep * (0.75 + rnd() * 0.25)]); }
    const lean = rnd() * 6.3, slope = rnd() * 0.35;
    facets.push([Math.cos(lean) * slope, Math.sin(lean) * slope, 0.62]);
  }
  const R = Math.ceil(r * 1.1);
  for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) {
    let px = Math.floor(x) + dx, py = Math.floor(y) + dy;
    if (wrap) { px = ((px % N) + N) % N; py = ((py % N) + N) % N; } else if (px < 0 || py < 0 || px >= N || py >= N) continue;
    const qx = (dx - (x - Math.floor(x))) / r, qy = (dy - (y - Math.floor(y))) / r;
    const u = qx * c + qy * s, v = (-qx * s + qy * c) / squash;
    let h = 1;
    if (round) { const d = 1 - u * u - v * v; if (d <= 0) continue; h = Math.sqrt(d); }
    else { for (const [a, b, k] of facets) h = Math.min(h, k - a * u - b * v); if (h <= 0) continue; }
    const p = py * N + px, top = base + h * tall;
    if (top > height[p]) { height[p] = top; set(p, h); }
  }
}

/* Each recipe fills height (mm), color (0 to 255) and roughness. `mm` is millimetres per pixel. */
const RECIPES = {
  dirt({ N, mm, wrap, seed, rnd, height, color, rough, put }) {
    const big = cloud(N, 3, 3, seed, wrap), fine = cloud(N, 24, 4, seed + 50, wrap, 0.65), damp = cloud(N, 4, 3, seed + 90, wrap), clod = cloud(N, 11, 3, seed + 130, wrap, 0.5);
    for (let p = 0; p < N * N; p++) {
      const lump = Math.max(0, clod[p] - 0.05), grain = rnd() - 0.5;
      height[p] = big[p] * 4 + lump * 13 + fine[p] * 2.6 + grain * 0.5;
      const wet = step(-0.05, 0.6, damp[p]), k = 1 + fine[p] * 0.22 + big[p] * 0.1 + grain * 0.16 + lump * 0.3;
      put(p, (124 - wet * 22) * k, (95 - wet * 20) * k, (66 - wet * 15) * k, 0.95 - wet * 0.24 + grain * 0.05);
    }
    const stones = Math.round((TILE * 1000) ** 2 / 900);
    for (let i = 0; i < stones; i++) {
      const r = (1.2 + rnd() ** 3 * 8) / mm, tone = 92 + rnd() * 62, warm = rnd() * 22, x = rnd() * N, y = rnd() * N;
      const base = height[Math.floor(y) * N + Math.floor(x)] - r * mm * 0.35;
      stone(height, N, wrap, { x, y, r, tall: r * mm * 0.9, base, rnd, round: rnd() > 0.4, set: (p, h) => put(p, tone + warm, tone + warm * 0.5, tone - warm * 0.2, 0.82, 0.82 + h * 0.2) });
    }
    // Dry grass and root ends
    for (let i = 0; i < 70; i++) {
      let x = rnd() * N, y = rnd() * N, a = rnd() * 6.3;
      const length = (12 + rnd() * 40) / mm, w = 0.55 / mm, tone = 0.75 + rnd() * 0.5, bend = ((rnd() - 0.5) * 0.06) * mm;
      for (let s = 0; s < length; s += 0.5) {
        x += Math.cos(a) * 0.5; y += Math.sin(a) * 0.5; a += bend * 0.5;
        const W = Math.max(1, w);
        for (let q = -W; q <= W; q += 0.7) {
          let px = Math.floor(x - Math.sin(a) * q), py = Math.floor(y + Math.cos(a) * q);
          if (wrap) { px = ((px % N) + N) % N; py = ((py % N) + N) % N; } else if (px < 0 || py < 0 || px >= N || py >= N) continue;
          const p = py * N + px;
          height[p] += 0.25; put(p, 168 * tone, 142 * tone, 92 * tone, 0.85);
        }
      }
    }
  },
  gravel({ N, mm, wrap, seed, rnd, height, put }) {
    const dust = cloud(N, 6, 5, seed, wrap, 0.6);
    for (let p = 0; p < N * N; p++) { height[p] = -14 + dust[p] * 2; const k = 0.6 + dust[p] * 0.2 + rnd() * 0.12; put(p, 92 * k, 84 * k, 74 * k, 0.97); }
    const area = (TILE * 1000) ** 2, tones = [[150, 145, 136], [128, 125, 120], [172, 166, 154], [146, 130, 112], [104, 104, 106], [160, 142, 120], [118, 124, 128]];
    const layers = [[area / 95, 4, 9, -9], [area / 150, 6, 14, -5], [area / 900, 9, 17, -2]];
    for (const [count, lo, hi, base] of layers) for (let i = 0; i < count; i++) {
      const mmR = lo + rnd() ** 1.6 * (hi - lo), [r, g, b] = tones[Math.floor(rnd() * tones.length)], k = 0.78 + rnd() * 0.34, vein = rnd() > 0.8;
      stone(height, N, wrap, { x: rnd() * N, y: rnd() * N, r: mmR / mm, tall: mmR * 1.15, base: base + rnd() * 3, rnd, round: rnd() > 0.8,
        set: (p, h) => { const t = k * (0.9 + 0.1 * h + (rnd() - 0.5) * 0.12) * (vein && Math.abs(dust[p]) < 0.05 ? 1.2 : 1) * (1 + dust[p] * 0.12); put(p, r * t, g * t, b * t, 0.84 + rnd() * 0.08, 1); } });
    }
  },
  asphalt({ N, mm, wrap, seed, rnd, height, color, put }) {
    const tar = cloud(N, 28, 4, seed, wrap, 0.6), wear = cloud(N, 5, 3, seed + 40, wrap), pit = cloud(N, 14, 3, seed + 70, wrap);
    for (let p = 0; p < N * N; p++) { height[p] = -1.6 + tar[p] * 0.8; const k = 0.8 + tar[p] * 0.2 + rnd() * 0.25; put(p, 44 * k, 43 * k, 43 * k, 0.72 + rnd() * 0.12); }
    const area = (TILE * 1000) ** 2;
    for (let i = 0; i < area / 22; i++) {
      const mmR = 1 + rnd() ** 2.2 * 4.6, x = rnd() * N, y = rnd() * N, at = Math.floor(y) * N + Math.floor(x);
      const pale = rnd(), tone = pale > 0.94 ? 150 + rnd() * 40 : pale > 0.6 ? 96 + rnd() * 28 : 66 + rnd() * 26, warm = (rnd() - 0.4) * 10;
      const deep = pit[at] > 0.34 ? 2 : 0;
      stone(height, N, wrap, { x, y, r: mmR / mm, tall: mmR * 0.75, base: -1.9 - deep + rnd() * 1.1, rnd, round: rnd() > 0.5,
        set: (p) => { const t = 0.9 + rnd() * 0.2; put(p, (tone + warm) * t, tone * t, (tone - warm) * t, 0.86 + rnd() * 0.08); } });
    }
    // Rolled flat, then worn
    for (let p = 0; p < N * N; p++) {
      height[p] = Math.min(height[p], 0.35 + tar[p] * 0.1);
      const k = 1 + wear[p] * 0.1;
      for (let c = 0; c < 3; c++) color[p * 3 + c] *= k;
    }
  },
  sand({ N, mm, wrap, seed, rnd, height, color, put }) {
    const bend = cloud(N, 2, 3, seed, wrap, 0.45), fine = cloud(N, 16, 4, seed + 30, wrap, 0.6), tone = cloud(N, 3, 3, seed + 60, wrap), fade = cloud(N, 3, 2, seed + 99, wrap);
    const ridges = wrap ? 9 : 9.4;
    for (let y = 0, p = 0; y < N; y++) for (let x = 0; x < N; x++, p++) {
      const phase = ((y / N) * ridges + (wrap ? Math.round(1) : 1.3) * (x / N) + bend[p] * 0.95) * Math.PI * 2;
      const wave = Math.sin(phase + 0.55 * Math.sin(phase)), strength = 0.55 + 0.45 * step(-0.5, 0.4, fade[p]), grain = rnd() - 0.5;
      height[p] = wave * 3.4 * strength + fine[p] * 1 + grain * 0.75;
      const k = 1 + wave * 0.045 + tone[p] * 0.05 + grain * 0.2 + fine[p] * 0.05, speck = rnd();
      put(p, 203 * k, 174 * k, 128 * k, 0.96);
      if (speck > 0.985) put(p, 120, 100, 78, 0.8); else if (speck < 0.01) put(p, 236, 224, 196, 0.5);
    }
    for (let i = 0; i < 46; i++) {
      const r = (1 + rnd() ** 2 * 3.4) / mm, x = rnd() * N, y = rnd() * N, shell = rnd() > 0.5, t = shell ? 218 : 130 + rnd() * 40;
      stone(height, N, wrap, { x, y, r, tall: r * mm * 0.8, base: height[Math.floor(y) * N + Math.floor(x)] - 0.4, rnd, round: true, set: (p) => put(p, t, t * 0.94, t * 0.86, shell ? 0.45 : 0.8) });
    }
  },
};
const ODD = {
  dirt: { r: 23, tone: [196, 186, 170], x: 0.31, y: 0.36 }, gravel: { r: 27, tone: [226, 220, 208], x: 0.6, y: 0.38 },
  asphalt: { r: 46, tone: [26, 25, 27], x: 0.36, y: 0.6, flat: true }, sand: { r: 20, tone: [92, 82, 74], x: 0.64, y: 0.42 },
};
const SEEDS = { dirt: 11, gravel: 23, asphalt: 5, sand: 41 };
const LOW = { dirt: 0.5, gravel: 0.62, asphalt: 0.8, sand: 0.75 };      // how strong the relief reads in the normal map

// Average of the pixels around each one, over a square. Wraps.
function blur(src, N, r) {
  const mid = new Float32Array(N * N), out = new Float32Array(N * N), w = 2 * r + 1;
  for (let y = 0; y < N; y++) {
    let s = 0;
    for (let k = -r; k <= r; k++) s += src[y * N + ((k + N) % N)];
    for (let x = 0; x < N; x++) { mid[y * N + x] = s / w; s += src[y * N + ((x + r + 1) % N)] - src[y * N + ((x - r + N) % N)]; }
  }
  for (let x = 0; x < N; x++) {
    let s = 0;
    for (let k = -r; k <= r; k++) s += mid[((k + N) % N) * N + x];
    for (let y = 0; y < N; y++) { out[y * N + x] = s / w; s += mid[((y + r + 1) % N) * N + x] - mid[((y - r + N) % N) * N + x]; }
  }
  return out;
}

function paint(N, fill) {
  const c = Object.assign(document.createElement("canvas"), { width: N, height: N }), x = c.getContext("2d"), img = x.createImageData(N, N);
  for (let p = 0; p < N * N; p++) { const q = p * 4; fill(p, img.data, q); img.data[q + 3] = 255; }
  x.putImageData(img, 0, 0);
  return c;
}

export function makeGround(kind, { size = 512, wrap = true, odd = false, seed = SEEDS[kind] } = {}) {
  const N = size, mm = (TILE * 1000) / N, rnd = rng(seed);
  const height = new Float32Array(N * N), color = new Float32Array(N * N * 3), rough = new Float32Array(N * N);
  const put = (p, r, g, b, q) => { color[p * 3] = r; color[p * 3 + 1] = g; color[p * 3 + 2] = b; rough[p] = q; };
  RECIPES[kind]({ N, mm, wrap, seed, rnd, height, color, rough, put });
  if (odd) {
    const o = ODD[kind], r = o.r / mm, x = o.x * N, y = o.y * N;
    if (o.flat) {
      const edge = cloud(N, 5, 3, 77, true);      // an oil stain
      for (let j = 0, p = 0; j < N; j++) for (let i = 0; i < N; i++, p++) {
        const k = 1 - step(0.75, 1.1, Math.hypot(i - x, (j - y) * 1.15) / r + edge[p] * 0.35);
        if (k > 0) { for (let c = 0; c < 3; c++) color[p * 3 + c] += (o.tone[c] - color[p * 3 + c]) * k * 0.8; rough[p] += (0.3 - rough[p]) * k; }
      }
    } else stone(height, N, true, { x, y, r, tall: o.r * 0.8, base: height[Math.floor(y) * N + Math.floor(x)], rnd: rng(3), wide: 0.85, round: kind !== "gravel", set: (p, h) => put(p, o.tone[0] * (0.85 + h * 0.15), o.tone[1] * (0.85 + h * 0.15), o.tone[2] * (0.85 + h * 0.15), 0.7) });
  }

  // Low places get less light, so they are drawn darker.
  const near = blur(height, N, Math.max(1, Math.round(3 / mm))), wide = blur(height, N, Math.max(2, Math.round(14 / mm)));
  for (let p = 0; p < N * N; p++) {
    const low = clamp((near[p] - height[p]) / 5, -0.5, 1) * 0.4 + clamp((wide[p] - height[p]) / 12, -0.5, 1) * 0.45, k = clamp(1 - low, 0.3, 1.15);
    for (let c = 0; c < 3; c++) color[p * 3 + c] *= k;
  }
  const nx = new Float32Array(N * N), ny = new Float32Array(N * N), nz = new Float32Array(N * N), power = LOW[kind] / (2 * mm);
  const at = (x, y) => (wrap ? height[(((y % N) + N) % N) * N + (((x % N) + N) % N)] : height[clamp(y, 0, N - 1) * N + clamp(x, 0, N - 1)]);
  for (let y = 0, p = 0; y < N; y++) for (let x = 0; x < N; x++, p++) {
    const a = -(at(x + 1, y) - at(x - 1, y)) * power, b = (at(x, y + 1) - at(x, y - 1)) * power, l = Math.hypot(a, b, 1);
    nx[p] = a / l; ny[p] = b / l; nz[p] = 1 / l;
  }
  const canvases = {
    color: paint(N, (p, d, q) => { for (let c = 0; c < 3; c++) d[q + c] = color[p * 3 + c]; }),
    normal: paint(N, (p, d, q) => { d[q] = nx[p] * 127.5 + 127.5; d[q + 1] = ny[p] * 127.5 + 127.5; d[q + 2] = nz[p] * 127.5 + 127.5; }),
    rough: paint(N, (p, d, q) => { d[q] = d[q + 2] = d[q + 1] = clamp(rough[p], 0, 1) * 255; }),
    lit: paint(N, (p, d, q) => { const k = 0.42 + 0.86 * Math.max(0, nx[p] * -0.5 + ny[p] * 0.45 + nz[p] * 0.74); for (let c = 0; c < 3; c++) d[q + c] = clamp(color[p * 3 + c] * k, 0, 255); }),
  };
  return { kind, size: N, canvases, ...measure(canvases.lit, N) };
}

/* Two measurements of the finished picture.
   seam    the step in brightness across the tile's edges, compared with the average step between neighbors inside.
   uneven  how much the brightness of 8 × 8 patches of the tile varies, as a share of the average. */
function measure(canvas, N) {
  const d = canvas.getContext("2d", { willReadFrequently: true }).getImageData(0, 0, N, N).data, L = new Float32Array(N * N);
  for (let p = 0; p < N * N; p++) L[p] = d[p * 4] * 0.3 + d[p * 4 + 1] * 0.59 + d[p * 4 + 2] * 0.11;
  const diff = (dx, dy, a) => { let s = 0; for (let b = 0; b < N; b++) { const [x, y] = dx ? [a, b] : [b, a]; s += Math.abs(L[y * N + x] - L[((y + dy) % N) * N + ((x + dx) % N)]); } return s / N; };
  let inside = 0;
  for (let a = 0; a < N - 1; a++) inside += diff(1, 0, a) + diff(0, 1, a);
  inside /= 2 * (N - 1);
  const seam = (diff(1, 0, N - 1) + diff(0, 1, N - 1)) / 2 / inside;
  const B = 8, k = N / B, means = new Float32Array(B * B);
  for (let p = 0; p < N * N; p++) means[Math.floor(Math.floor(p / N) / k) * B + Math.floor((p % N) / k)] += L[p] / (k * k);
  const mean = means.reduce((a, b) => a + b) / means.length;
  return { seam, uneven: Math.sqrt(means.reduce((a, b) => a + (b - mean) ** 2, 0) / means.length) / mean };
}

// A standard material from a ground's canvases.
export function groundMaterial(ground, extra = {}) {
  const tex = (c, data) => { const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; if (!data) t.colorSpace = THREE.SRGBColorSpace; return t; };
  return new THREE.MeshStandardMaterial({ map: tex(ground.canvases.color), normalMap: tex(ground.canvases.normal, true), roughnessMap: tex(ground.canvases.rough, true), roughness: 1, metalness: 0, ...extra });
}

// A flat piece of ground at y = 0 whose texture is laid out in metres. Round pieces fade out at the edge.
export function groundPatch(ground, { radius, width, depth, fade = 0.16 }) {
  const g = radius ? new THREE.CircleGeometry(radius, 64) : new THREE.PlaneGeometry(width, depth, 1, 1);
  g.rotateX(-Math.PI / 2);
  const { position, uv } = g.attributes;
  for (let i = 0; i < position.count; i++) uv.setXY(i, position.getX(i) / TILE + 0.5, -position.getZ(i) / TILE + 0.5);
  const m = groundMaterial(ground, radius ? { transparent: true } : {});
  if (radius) {
    m.onBeforeCompile = (s) => {
      s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec2 vFlat;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvFlat = position.xz;");
      s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec2 vFlat;").replace("#include <map_fragment>", `#include <map_fragment>\ndiffuseColor.a *= 1. - smoothstep(${(radius * (1 - fade)).toFixed(4)}, ${radius.toFixed(4)}, length(vFlat));`);
    };
    m.customProgramCacheKey = () => `b11-fade-${radius}-${fade}`;
  }
  const mesh = new THREE.Mesh(g, m);
  mesh.receiveShadow = true;
  mesh.renderOrder = -5;
  return mesh;
}
export function freeGround(mesh) {
  mesh.geometry.dispose();
  for (const t of [mesh.material.map, mesh.material.normalMap, mesh.material.roughnessMap]) t.dispose();
  mesh.material.dispose();
}
