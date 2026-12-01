/* Surface colors for the b07 cards, worked out from each pixel's place on the model. No three.js here. */
import { at, raster } from "./b07-bake.js";
import { clamp, fbm, lettering, mix, noise, smooth } from "./b07-math.js";

// Painted steel with grime: the same color for a point on the high poly or a pixel of the low poly's texture.
export const PAINTS = { red: [0.5, 0.115, 0.075], olive: [0.235, 0.26, 0.135], blue: [0.19, 0.29, 0.36] };
export function steel(x, y, z, base) {
  const low = fbm(x * 9 + 3, y * 9, z * 9, 3), fine = noise(x * 160, y * 160, z * 160);
  const dust = smooth(0.5, 0.72, fbm(x * 16, y * 11 + 5, z * 16, 4)) * 0.4 + smooth(0.06, 0, y) * 0.35;
  let c = base.map((v) => v * (0.8 + 0.36 * low + 0.06 * (fine - 0.5)));
  c = mix(c, [0.29, 0.25, 0.2], clamp(dust));
  const run = smooth(0.66, 0.74, fbm(x * 34 + 9, y * 5, z * 34, 3));                 // rust streaks, running down
  return mix(c, [0.27, 0.13, 0.065], run * 0.55);
}

// The cap and its lever are black plastic, wherever they are found.
const onCap = (x, y, z) => { const h = (x - 0.1375) * 0.7945 + (y - 0.3425) * 0.6075; return h > 0.0235 && Math.hypot(x - 0.1375 - h * 0.7945, y - 0.3425 - h * 0.6075) < 0.036 || (h > 0.002 && z > 0.034 && x > 0.11); };
const canColor = (x, y, z, base) => (onCap(x, y, z) ? steel(x + 4, y, z, [0.15, 0.15, 0.148]) : steel(x, y, z, base));

export const paints = {
  // Colors at points.
  points({ pos, base }) {
    const out = new Float32Array(pos.length);
    for (let i = 0; i < pos.length; i += 3) out.set(canColor(pos[i], pos[i + 1], pos[i + 2], base), i);
    return out;
  },
  // Colors at texture pixels, rows y0 to y1, as bytes.
  texture({ low, W, base, y0, y1 }) {
    const r = raster(low, W), out = new Uint8ClampedArray((y1 - y0) * W * 4), p = [0, 0, 0];
    for (let i = 0; i < out.length / 4; i++) {
      const o = y0 * W + i, f = r.tri[o];
      out[i * 4 + 3] = f < 0 ? 0 : 255;
      if (f < 0) continue;
      at(low.pos, 3, f, r.b1[o], r.b2[o], p);
      const c = low.part[f] === 2 && p[0] * 0.7945 + p[1] * 0.6075 > 0.3415 ? canColor(p[0], p[1], p[2], base) : steel(p[0], p[1], p[2], base);
      for (let k = 0; k < 3; k++) out[i * 4 + k] = c[k] * 255;
    }
    return out;
  },
  // Noise and print for the ammunition box, one set of bytes per pixel: [large noise, fine noise, grime, print].
  boxFields({ low, W, y0, y1 }) {
    const r = raster(low, W), out = new Uint8ClampedArray((y1 - y0) * W * 4), p = [0, 0, 0], text = lettering("ORVEL 20", -0.057, 0.067, 0.0095, 0.0055);
    for (let i = 0; i < out.length / 4; i++) {
      const o = y0 * W + i, f = r.tri[o];
      if (f < 0) continue;
      const [x, y, z] = at(low.pos, 3, f, r.b1[o], r.b2[o], p);
      out[i * 4] = 255 * fbm(x * 26 + 3, y * 26, z * 26, 4);
      out[i * 4 + 1] = 255 * fbm(x * 120, y * 120, z * 120, 3);
      out[i * 4 + 2] = 255 * clamp(fbm(x * 13, y * 7 + 2, z * 13, 4) * 0.9 + smooth(0.05, 0, y) * 0.3);
      const side = z > 0 ? x : -x;
      if (low.part[f] === 0 && Math.abs(z) > 0.06 && y < 0.14) out[i * 4 + 3] = 255 * Math.max(1 - smooth(0.0016, 0.0024, text(side, y)), (1 - smooth(0.002, 0.0026, Math.abs(y - 0.108))) * (Math.abs(x) < 0.056 ? 1 : 0)) * smooth(0.3, 0.4, fbm(x * 60, y * 60, z * 60 + 4, 3));
    }
    return out;
  },
};

/* The gas bottle: color, roughness and metalness per pixel. part: 0 painted steel, 1 brass, 2 black plastic, 3 rolled rim.
   Returns bytes in two images: color (RGB) and [roughness, metalness] (R, G). */
paints.bottle = ({ low, W, y0, y1, label }) => {
  const r = raster(low, W), n = (y1 - y0) * W, color = new Uint8ClampedArray(n * 4), rm = new Uint8ClampedArray(n * 4), p = [0, 0, 0];
  for (let i = 0; i < n; i++) {
    const o = y0 * W + i, f = r.tri[o];
    color[i * 4 + 3] = rm[i * 4 + 3] = 255;
    if (f < 0) { rm[i * 4] = 128; continue; }
    const [x, y, z] = at(low.pos, 3, f, r.b1[o], r.b2[o], p), part = low.part[f], rad = Math.hypot(x, z);
    const big = fbm(x * 14 + 3, y * 14, z * 14, 4), fine = fbm(x * 150, y * 150, z * 150, 2), grime = smooth(0.5, 0.75, fbm(x * 18, y * 9 + 4, z * 18, 4)) * 0.6 + smooth(0.05, 0, y) * 0.5;
    let c, rough, metal = 0;
    if (part === 1) {
      const t = smooth(0.45, 0.65, big);
      c = mix([0.78, 0.6, 0.3], [0.42, 0.33, 0.2], t * 0.7); rough = 0.24 + 0.22 * t + 0.1 * fine; metal = 1 - 0.25 * t;
    } else if (part === 2) { c = mix([0.06, 0.06, 0.062], [0.2, 0.19, 0.17], grime * 0.5); rough = 0.62 + 0.15 * fine; }
    else {
      // Paint chips along rims, welds and the foot, with bare steel and rust in them.
      const rim = Math.max(1 - smooth(0.002, 0.02, Math.abs(y - 0.395)) , 1 - smooth(0.0, 0.016, y), (1 - smooth(0.004, 0.014, Math.abs(y - 0.262))) * 0.45, rad > 0.1 ? (1 - smooth(0.004, 0.016, Math.abs(y - 0.05))) * 0.5 : 0);
      const v = big + (fine - 0.5) * 0.12 + rim * 0.3, chip = smooth(0.66, 0.675, v), core = smooth(0.71, 0.73, v);
      c = mix([0.16, 0.34, 0.42], [0.19, 0.42, 0.5], big);
      let sheen = 0.26 + 0.12 * big;
      const a = Math.atan2(x, z);                                            // label on the front: plastic film, glossier
      if (low.part[f] === 0 && rad > 0.125 && Math.abs(a) < 0.95 && y > 0.095 && y < 0.225) {
        const lx = Math.floor((a / 1.9 + 0.5) * label.w), ly = Math.floor((1 - (y - 0.095) / 0.13) * label.h), q = (Math.min(label.h - 1, ly) * label.w + Math.min(label.w - 1, lx)) * 4;
        c = [label.data[q] / 255, label.data[q + 1] / 255, label.data[q + 2] / 255]; sheen = 0.14;
      }
      c = mix(c, [0.24, 0.2, 0.15], clamp(grime) * 0.6);
      rough = sheen + grime * 0.5;
      c = mix(c, mix([0.28, 0.13, 0.06], [0.42, 0.2, 0.09], fine), chip); rough += (0.9 - rough) * chip;
      c = mix(c, [0.62, 0.61, 0.59].map((k) => k * (0.85 + 0.25 * fine)), core); rough += (0.34 + 0.2 * fine - rough) * core; metal = core;
    }
    for (let k = 0; k < 3; k++) color[i * 4 + k] = c[k] * 255;
    rm[i * 4] = clamp(rough) * 255; rm[i * 4 + 1] = clamp(metal) * 255;
  }
  return { color, rm };
};

/* The food tin, per pixel of its sheet, from the undented shape.
   label and fine are images in the label's own layout: print, and the small print that was left out.
   Returns color without print, with print, with small print; heights (metres) without and with fine scratches; print cover;
   and which pixels belong to the left out details. */
paints.tin = ({ low, W, y0, y1, label, fine }) => {
  const r = raster(low, W), n = (y1 - y0) * W, p = [0, 0, 0];
  const img = () => new Uint8ClampedArray(n * 4);
  const out = { bare: img(), print: img(), all: img(), orm: img(), h0: new Float32Array(n), h1: new Float32Array(n), inked: new Uint8Array(n), left: new Uint8Array(n), part: new Uint8Array(n).fill(255) };
  const code = lettering("L20 E02", -0.0105, 0.0185, 0.0021, 0.0011), dings = [[-0.5, 0.034, 0.005, 0.0009], [0.15, 0.022, 0.004, 0.0007], [-1.4, 0.07, 0.006, 0.001], [2.2, 0.05, 0.007, 0.0012], [-0.2, 0.088, 0.004, 0.0006]];
  const pick = (im, u, v) => { const x = Math.min(im.w - 1, Math.max(0, Math.floor(u * im.w))), y = Math.min(im.h - 1, Math.max(0, Math.floor((1 - v) * im.h))), q = (y * im.w + x) * 4; return [im.data[q] / 255, im.data[q + 1] / 255, im.data[q + 2] / 255, im.data[q + 3] / 255]; };
  for (let i = 0; i < n; i++) {
    const o = y0 * W + i, f = r.tri[o];
    for (const k of ["bare", "print", "all", "orm"]) out[k][i * 4 + 3] = 255;
    if (f < 0) continue;
    const [x, y, z] = at(low.pos, 3, f, r.b1[o], r.b2[o], p), part = low.part[f], a = Math.atan2(x, z), rad = Math.hypot(x, z);
    out.part[i] = part;
    let h = 0, scratch = 0, c, rough, metal = 1;
    const big = fbm(x * 60, y * 60, z * 60, 4), grain = noise(x * 900, y * 200, z * 900), rust = smooth(0.6, 0.68, big + (part === 1 ? 0.04 : 0) + (noise(x * 500, y * 500, z * 500) - 0.5) * 0.1);
    // Bare tinplate.
    c = mix([0.63, 0.62, 0.6], [0.5, 0.49, 0.47], big); rough = 0.28 + 0.16 * big + 0.08 * grain;
    c = mix(c, mix([0.33, 0.16, 0.07], [0.45, 0.22, 0.1], grain), rust); rough += (0.88 - rough) * rust; metal = 1 - rust;
    h -= rust * 0.00012;
    const line = (part !== 2 && part !== 3 && Math.abs(noise(a * 9 + y * 300, y * 60 - a * 4, 3.3) - 0.5) < 0.008) || Math.abs(noise(x * 260 + z * 170, z * 260 - x * 120, 9.1) - 0.5) < 0.006;
    if (part !== 0 && line) scratch = -0.00006;
    if (part === 0) {
      const inside = y > 0.0085 && y < 0.1015;
      // Beads around the wall, dings, and the soldered seam at the back.
      if (y > 0.027 && y < 0.084) h += 0.00085 * Math.cos((y - 0.0555) / 0.0071 * Math.PI * 2) * smooth(0.027, 0.032, y) * smooth(0.084, 0.079, y);
      for (const [da, dy, w, deep] of dings) { const q = (((a - da) * 0.0372) ** 2 + (y - dy) ** 2) / (w * w); if (q < 6) h -= deep * Math.exp(-q); }
      h += 0.0004 * (1 - smooth(0.0012, 0.0022, Math.abs(Math.abs(a) - Math.PI) * 0.0372));
      const u = a / (Math.PI * 2) + 0.5, v = (y - 0.0085) / 0.093;
      // Torn corner near the top.
      const torn = noise(a * 8, y * 160, 4) * 0.35 + (((a - 0.85) / 0.5) ** 2 + ((y - 0.104) / 0.028) ** 2);
      if (inside && torn > 0.85) {
        const paper = [0.83, 0.79, 0.69].map((k) => k * (0.92 + 0.1 * noise(x * 700, y * 700, z * 700)));
        const dirt = smooth(0.5, 0.7, fbm(x * 45 + 8, y * 30, z * 45, 4)) * 0.4 + smooth(0.028, 0.009, y) * 0.25, grime = [0.36, 0.29, 0.2];
        h += 0.00022; metal = 0; rough = 0.72 - 0.1 * (1 - dirt);
        const ink = pick(label, u, v), small = pick(fine, u, v);
        const printed = mix(paper, ink, ink[3]);
        out.bare.set(mix(paper, grime, dirt).map((k) => k * 255), i * 4);
        out.print.set(mix(printed, grime, dirt).map((k) => k * 255), i * 4);
        out.all.set(mix(mix(printed, small, small[3]), grime, dirt).map((k) => k * 255), i * 4);
        out.inked[i] = ink[3] > 0.5 ? 1 : 0;
        out.left[i] = small[3] > 0.02 ? 1 : 0;
        if (small[3] > 0.02) out.inked[i] = 0;
        out.orm.set([255, rough * 255, 0], i * 4);
        out.h0[i] = h; out.h1[i] = h + (line && noise(x * 90, y * 90, z * 90) > 0.55 ? -0.00008 : 0);
        continue;
      }
    } else if (part === 2) {
      h += 0.0007 * (Math.exp(-(((rad - 0.0305) / 0.001) ** 2)) - Math.exp(-(((rad - 0.0275) / 0.0012) ** 2)) + 0.7 * Math.exp(-(((rad - 0.0235) / 0.0008) ** 2)));
      h -= 0.00035 * Math.exp(-(((rad - 0.0336) / 0.0004) ** 2));
      h -= 0.0012 * Math.exp(-((x / 0.008) ** 2 + ((z + 0.017) / 0.005) ** 2));
      h += 0.0004 * (1 - smooth(0.0003, 0.0007, code(x, z)));
    } else if (part === 3) h += 0.0008 * (Math.exp(-(((rad - 0.03) / 0.0012) ** 2)) + Math.exp(-(((rad - 0.02) / 0.0012) ** 2)));
    if (part === 2) {
      // Ink-jet date: part of the print.
      const d = code(x, z + 0.0335 );
      if (d < 0.0004) { out.inked[i] = 1; out.print.set([30, 34, 60], i * 4); out.all.set([30, 34, 60], i * 4); }
    }
    out.bare.set(c.map((k) => k * 255), i * 4);
    if (!out.inked[i]) { out.print.set(c.map((k) => k * 255), i * 4); out.all.set(c.map((k) => k * 255), i * 4); }
    out.orm.set([255, rough * 255, metal * 255], i * 4);
    out.h0[i] = h; out.h1[i] = h + scratch; if (scratch) out.left[i] = 1;
  }
  return out;
};
