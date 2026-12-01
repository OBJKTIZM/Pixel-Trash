/* A real BC1 (DXT1) encoder and decoder. Every 4 × 4 block becomes two 16 bit colors and sixteen 2 bit choices: 8 bytes. */
const to565 = (c) => (Math.round(Math.min(255, Math.max(0, c[0])) * 31 / 255) << 11) | (Math.round(Math.min(255, Math.max(0, c[1])) * 63 / 255) << 5) | Math.round(Math.min(255, Math.max(0, c[2])) * 31 / 255);
const from565 = (v) => { const r = v >> 11, g = (v >> 5) & 63, b = v & 31; return [(r << 3) | (r >> 2), (g << 2) | (g >> 4), (b << 3) | (b >> 2)]; };
export function palette(c0, c1) {
  const a = from565(c0), b = from565(c1);
  return c0 > c1 ? [a, b, a.map((v, k) => Math.round((2 * v + b[k]) / 3)), a.map((v, k) => Math.round((v + 2 * b[k]) / 3))] : [a, b, a.map((v, k) => (v + b[k]) >> 1), [0, 0, 0]];
}
// Best choice for each pixel, and the total error.
function choose(px, c0, c1) {
  const pal = palette(c0, c1), n = c0 > c1 ? 4 : 3, pick = new Uint8Array(16);
  let error = 0;
  for (let i = 0; i < 16; i++) {
    let best = Infinity;
    for (let k = 0; k < n; k++) { const dr = px[i * 3] - pal[k][0], dg = px[i * 3 + 1] - pal[k][1], db = px[i * 3 + 2] - pal[k][2], e = dr * dr + dg * dg + db * db; if (e < best) { best = e; pick[i] = k; } }
    error += best;
  }
  return { c0, c1, pick, error };
}
const ordered = (p, q) => { const a = to565(p), b = to565(q); return a >= b ? [a, b] : [b, a]; };
/* method "box": the corners of the block's color box, pulled in a little.
   method "fit": the line through the block's colors, then two rounds of fitting the two colors to the choices made. */
function encodeBlock(px, method) {
  const lo = [255, 255, 255], hi = [0, 0, 0], mean = [0, 0, 0];
  for (let i = 0; i < 48; i++) { const k = i % 3, v = px[i]; if (v < lo[k]) lo[k] = v; if (v > hi[k]) hi[k] = v; mean[k] += v / 16; }
  if (method === "box") { const inset = hi.map((h, k) => (h - lo[k]) / 16); return choose(px, ...ordered(hi.map((h, k) => h - inset[k]), lo.map((l, k) => l + inset[k]))); }
  let xx = 0, xy = 0, xz = 0, yy = 0, yz = 0, zz = 0;
  for (let i = 0; i < 16; i++) { const x = px[i * 3] - mean[0], y = px[i * 3 + 1] - mean[1], z = px[i * 3 + 2] - mean[2]; xx += x * x; xy += x * y; xz += x * z; yy += y * y; yz += y * z; zz += z * z; }
  let a = [hi[0] - lo[0] + 0.01, hi[1] - lo[1] + 0.01, hi[2] - lo[2] + 0.01];
  for (let n = 0; n < 6; n++) { const b = [xx * a[0] + xy * a[1] + xz * a[2], xy * a[0] + yy * a[1] + yz * a[2], xz * a[0] + yz * a[1] + zz * a[2]], l = Math.hypot(...b); if (l < 1e-6) break; a = b.map((v) => v / l); }
  const l = Math.hypot(...a); a = a.map((v) => v / l);
  let min = Infinity, max = -Infinity;
  for (let i = 0; i < 16; i++) { const t = (px[i * 3] - mean[0]) * a[0] + (px[i * 3 + 1] - mean[1]) * a[1] + (px[i * 3 + 2] - mean[2]) * a[2]; min = Math.min(min, t); max = Math.max(max, t); }
  const spot = (t) => mean.map((m, k) => m + a[k] * t);
  let best = choose(px, ...ordered(spot(max), spot(min)));
  for (let round = 0; round < 2; round++) {
    if (best.c0 === best.c1) break;
    let aa = 0, ab = 0, bb = 0;
    const p = [0, 0, 0], q = [0, 0, 0];
    for (let i = 0; i < 16; i++) { const w = [1, 0, 2 / 3, 1 / 3][best.pick[i]], u = 1 - w; aa += w * w; ab += w * u; bb += u * u; for (let k = 0; k < 3; k++) { p[k] += w * px[i * 3 + k]; q[k] += u * px[i * 3 + k]; } }
    const det = aa * bb - ab * ab;
    if (Math.abs(det) < 1e-6) break;
    const next = choose(px, ...ordered(p.map((v, k) => (v * bb - q[k] * ab) / det), q.map((v, k) => (v * aa - p[k] * ab) / det)));
    if (next.error >= best.error) break;
    best = next;
  }
  return best;
}
// image: { width, height, data } as RGBA. Returns the blocks as bytes.
export function encode({ width: w, height: h, data }, method = "fit") {
  const bw = Math.ceil(w / 4), bh = Math.ceil(h / 4), out = new Uint8Array(bw * bh * 8), px = new Uint8Array(48);
  for (let by = 0; by < bh; by++) for (let bx = 0; bx < bw; bx++) {
    for (let i = 0; i < 16; i++) { const x = Math.min(w - 1, bx * 4 + (i & 3)), y = Math.min(h - 1, by * 4 + (i >> 2)), o = (y * w + x) * 4; px[i * 3] = data[o]; px[i * 3 + 1] = data[o + 1]; px[i * 3 + 2] = data[o + 2]; }
    const { c0, c1, pick } = encodeBlock(px, method), at = (by * bw + bx) * 8;
    out[at] = c0 & 255; out[at + 1] = c0 >> 8; out[at + 2] = c1 & 255; out[at + 3] = c1 >> 8;
    for (let r = 0; r < 4; r++) out[at + 4 + r] = pick[r * 4] | (pick[r * 4 + 1] << 2) | (pick[r * 4 + 2] << 4) | (pick[r * 4 + 3] << 6);
  }
  return out;
}
export function blockAt(blocks, w, bx, by) {
  const at = (by * Math.ceil(w / 4) + bx) * 8, c0 = blocks[at] | (blocks[at + 1] << 8), c1 = blocks[at + 2] | (blocks[at + 3] << 8);
  return { c0, c1, colors: palette(c0, c1), pick: Array.from({ length: 16 }, (_, i) => (blocks[at + 4 + (i >> 2)] >> ((i & 3) * 2)) & 3) };
}
export function decode(blocks, w, h) {
  const out = new ImageData(w, h), bw = Math.ceil(w / 4), bh = Math.ceil(h / 4);
  for (let by = 0; by < bh; by++) for (let bx = 0; bx < bw; bx++) {
    const b = blockAt(blocks, w, bx, by);
    for (let i = 0; i < 16; i++) {
      const x = bx * 4 + (i & 3), y = by * 4 + (i >> 2);
      if (x >= w || y >= h) continue;
      const o = (y * w + x) * 4, c = b.colors[b.pick[i]];
      out.data[o] = c[0]; out.data[o + 1] = c[1]; out.data[o + 2] = c[2]; out.data[o + 3] = 255;
    }
  }
  return out;
}
export function half({ width: w, height: h, data }) {
  const W = Math.max(1, w >> 1), H = Math.max(1, h >> 1), out = new ImageData(W, H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) for (let k = 0; k < 4; k++) {
    const x1 = Math.min(w - 1, x * 2 + 1), y1 = Math.min(h - 1, y * 2 + 1), x0 = Math.min(w - 1, x * 2), y0 = Math.min(h - 1, y * 2);
    out.data[(y * W + x) * 4 + k] = (data[(y0 * w + x0) * 4 + k] + data[(y0 * w + x1) * 4 + k] + data[(y1 * w + x0) * 4 + k] + data[(y1 * w + x1) * 4 + k] + 2) >> 2;
  }
  return out;
}
export function mips(image) {
  const list = [image];
  while (list.at(-1).width > 1 || list.at(-1).height > 1) list.push(half(list.at(-1)));
  return list;
}
// Memory for a whole mip chain. Block formats store whole blocks, however small the level.
export function memory(w, h, { bits, block = 1 }) {
  let n = 0;
  for (;;) {
    n += block === 1 ? (w * h * bits) / 8 : Math.ceil(w / block) * Math.ceil(h / block) * ((block * block * bits) / 8);
    if (w === 1 && h === 1) return n;
    w = Math.max(1, w >> 1); h = Math.max(1, h >> 1);
  }
}
export function difference(a, b) {
  const { width: w, height: h } = a, bw = Math.ceil(w / 4), bh = Math.ceil(h / 4), each = new Float64Array(bw * bh);
  let sum = 0, peak = 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const o = (y * w + x) * 4; for (let k = 0; k < 3; k++) { const d = a.data[o + k] - b.data[o + k]; sum += d * d; peak = Math.max(peak, Math.abs(d)); each[(y >> 2) * bw + (x >> 2)] += d * d; } }
  // The 48 × 48 pixel window with the most error, to open on
  let worst = -1, at = [0, 0];
  for (let y = 0; y + 12 <= bh; y += 2) for (let x = 0; x + 12 <= bw; x += 2) { let s = 0; for (let j = 0; j < 12; j++) for (let i = 0; i < 12; i++) s += each[(y + j) * bw + x + i]; if (s > worst) { worst = s; at = [x * 4, y * 4]; } }
  return { rms: Math.sqrt(sum / (w * h * 3)), peak, at, each };
}
