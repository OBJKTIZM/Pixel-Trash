// Colour sums, shared by the scripts here.
// Colour strength is OKLCH chroma: how far a colour sits from the grey of the same lightness, as the eye sees it.
// Black, white and every grey score 0; the drum's blue scores about 5, rust 8, a traffic cone 20 (times 100 here).
// Plain "saturation" would not do: it calls a nearly black brown or a nearly white cream as strong as a red.
const lin = (v) => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
const enc = (v) => Math.round(255 * Math.min(1, Math.max(0, v <= 0.0031308 ? v * 12.92 : 1.055 * Math.max(0, v) ** (1 / 2.4) - 0.055)));
export function lab([r, g, b]) {
  [r, g, b] = [lin(r), lin(g), lin(b)];
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b), m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b), s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [100 * (0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s), 100 * (1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s), 100 * (0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s)];
}
export function rgb([L, a, b]) {
  L /= 100; a /= 100; b /= 100;
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3, m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3, s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [enc(4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s), enc(-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s), enc(-0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s)];
}
export const strength = ([, a, b]) => Math.hypot(a, b);
export const hue = ([, a, b]) => ((Math.atan2(b, a) * 180) / Math.PI + 360) % 360;
export const apart = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
export const hex = (c) => "#" + c.map((v) => v.toString(16).padStart(2, "0")).join("");
export const unhex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
export const mean = (a) => a.reduce((s, v) => s + v, 0) / a.length;
export const at = (sorted, q) => sorted[Math.min(sorted.length - 1, Math.floor(q * sorted.length))];
export const middle = (a) => at([...a].sort((x, y) => x - y), 0.5);
