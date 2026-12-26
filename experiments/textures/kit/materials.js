// What things are made of. For each material: its clean colour, its grain (the fine pattern of the plain surface), the
// colour it ages to, and how it answers each cause of wear. The colours come from the colour survey (results/family.json).
// Part of the plain surface goes over to the aged colour as it ages, in patches; the rest keeps its clean colour. wear.js decides where.

// ---------- small maths, shared with wear.js ----------
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
export const mix = (c, d, t) => (t <= 0 ? c : [c[0] + (d[0] - c[0]) * t, c[1] + (d[1] - c[1]) * t, c[2] + (d[2] - c[2]) * t]);
export const times = (c, k) => [c[0] * k, c[1] * k, c[2] * k];
export const rgb = (c) => { if (Array.isArray(c)) return c; if (!/^#[0-9a-f]{6}$/i.test(c)) throw new Error(`"${c}" is not a colour the kit can read: write it as "#358d84"`); return [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)); };

// OKLab: a way of writing colours in which equal steps look equal. Used to age a colour, and to measure how far one moved.
const lin = (v) => { v = clamp(v, 0, 255) / 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
const unlin = (v) => 255 * clamp(v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055);
export function lab(c) {
  const [r, g, b] = c.map(lin), l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b), m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b), s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s];
}
function unlab([L, a, b]) {
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3, m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3, s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s].map(unlin);
}
export const apart = (c, d) => { const a = lab(c), b = lab(d); return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]); };
const faded = (c, strength, lift) => { const [L, a, b] = lab(c); return unlab([L + lift * (lift < 0 ? L : 1 - L), a * strength, b * strength]); };

// ---------- answers to wear ----------
// wet: what water leaves: [thin, two body tones, thickest, the line where it dried]. grip: what hands leave. bare: rubbed through to.
// chip: what a knock shows [inside, its rim]. split: [the gap, the pale lip]. dirt: what gathers in a corner.
// heat: colours in order, from the cool side to the hot one: [how far in, 0 to 1, colour].
const RUST = ["#96806a", "#864824", "#aa6432", "#562a18", "#3a2218"], MUCK = ["#8a7a62", "#5c4a35", "#6b5a42", "#3a2e22", "#33281d"];
const SOOT = "#221f1e", STEEL_HEAT = [[0, "#b8a068"], [0.2, "#9e6c3a"], [0.36, "#704458"], [0.52, "#3e4c7c"], [0.7, "#546878"], [0.86, SOOT]];
const metal = { bare: "#eceeef", chip: ["#e2e5e6", "#686b70"], grip: "#54493d", split: ["#1c1b1b", "#e4e7e8"], dirt: "#4a3c2e", heat: STEEL_HEAT };
const steel = { ...metal, wet: RUST, rusts: true };
const plastic = { wet: MUCK, dirt: "#382a20", grip: "#3a2e24", heat: [[0, "#8a4a30"], [0.22, "#5c3224"], [0.5, "#2e1712"], [1, "#46281e"]] };
const paper = { dirt: "#4e4030", grip: "#5a4836", heat: [[0, "#a87840"], [0.35, "#5c3a20"], [0.7, "#201814"]] };

// ---------- grain ----------
// Each is told the place along the grain (u) and across it (v), in millimetres, through noise: n(length, width, seed), 0 to 1.
const GRAIN = {
  brushed: (c, n) => times(c, 1 + (n(9, 0.7, 5) - 0.5) * 0.07 + (n(12, 30, 6) - 0.5) * 0.06),
  cast: (c, n) => times(c, 1 + (n(0.8, 0.8, 7) - 0.5) * 0.09),
  smooth: (c, n) => times(c, 1 + (n(25, 8, 8) - 0.5) * 0.03),
  // big: 1 for a handle, up to 4 for a board half a metre long. A long board has long thin lines and little else.
  wood: (c, n, big = 1) => { if (big > 1) { const k = 1 / big, s = n(38 * big, 1.5, 44) * 0.5 + n(20 * big, 0.8, 45) * 0.5;
      return mix(times(c, 1 + (n(60 * big, 16, 41) - 0.5) * (0.1 + 0.2 * k) + (s - 0.5) * 0.36), times(c, 0.55), smooth(0.76, 0.9, n(45 * big, 1.4, 46)) * (0.35 + 0.25 * k)); }
    const s = n(38, 1.2, 44) * 0.65 + n(14, 0.6, 45) * 0.35;
    return mix(times(c, 1 + (n(34, 8, 41) - 0.5) * 0.3 + (s - 0.5) * 0.3), times(c, 0.5), smooth(0.66, 0.86, n(50, 1.8, 46)) * 0.6); },
  bone: (c, n) => mix(times(c, 1 + (n(18, 2, 11) - 0.5) * 0.12), times(c, 0.5), smooth(0.66, 0.76, n(2.6, 1.1, 12)) * 0.75),   // jigged: cut all over with short gouges, as on a knife's handle
  fibre: (c, n) => times(c, 1 + (n(3, 0.6, 9) - 0.5) * 0.08 + (n(9, 6, 10) - 0.5) * 0.05),
};

// ---------- the family ----------
// soaks: thin wet goes into it, so print shows through the stain. look: three.js metalness and roughness. aged: given, or worked out for another colour: it keeps this share of its
// strength and goes paler (or, below 0, darker) by lift. sun: what full sun does, where that is something else: paint dulls and darkens, but chalks in the sun; wood turns silver grey.
export const MATERIALS = {
  "bare steel":     { clean: "#a4a9ae", aged: "#9d958b", grain: "brushed", metal: 0.6, rough: 0.36, ...steel },
  "aluminium":      { clean: "#b2b5b5", aged: "#918e88", grain: "cast", metal: 0.45, rough: 0.5, ...metal, wet: ["#a5a49f", "#cfcec6", "#c0beb4", "#918e88", "#76736c"] },
  "brass":          { clean: "#c4963e", aged: "#967033", grain: "cast", metal: 0.5, rough: 0.45, ...metal, bare: "#e6c06a", chip: ["#e6c472", "#7a5a28"], wet: ["#96924e", "#709e80", "#5a8a6e", "#4a7058", "#3c4a34"] },
  "painted metal":  { clean: "#456c7c", keeps: 0.8, lift: -0.14, sun: [0.75, 0.13], grain: "smooth", metal: 0.15, rough: 0.55, ...steel, bare: "#a4a9ae", chip: ["#6a4028", "pale"], split: ["#1c1b1b", "pale"], heat: [[0, "#6a5030"], [0.4, "#3a2a20"], [0.8, SOOT]] },
  "wood":           { clean: "#90542b", aged: "#8a7a68", sun: "#857f74", soaks: true, grain: "wood", metal: 0, rough: 0.72, wet: ["#6e4326", "#523220", "#5c3a24", "#2e1c12", "#24160e"], dirt: "#33221a", grip: "#2c1610", bare: "raw", chip: ["raw", "#5a3820"], split: ["#160b08", "raw"], raw: "#d6a470", heat: [[0, "#4a2c18"], [0.25, "#110e0d"], [0.85, "#110e0d"], [1, "#928d86"]] },
  "coloured plastic": { clean: "#b21412", keeps: 0.6, lift: 0.2, grain: "smooth", metal: 0, rough: 0.42, ...plastic, bare: "pale", chip: ["pale", "deep"], split: ["#1a1412", "pale"] },
  "white plastic":  { clean: "#e2dccc", aged: "#cdbf9d", grain: "smooth", metal: 0, rough: 0.45, ...plastic, bare: "#f0ece0", chip: ["#f0ece0", "deep"], split: ["#2a221a", "#f4f0e6"] },
  "rubber":         { clean: "#25262a", aged: "#454241", grain: "smooth", metal: 0, rough: 0.8, ...plastic, bare: "#6a6866", chip: ["#4e4c4a", "#121214"], split: ["#080808", "#6e6b67"] },   // and black plastic
  "card":           { clean: "#a87e4e", aged: "#8c6a44", soaks: true, grain: "fibre", metal: 0, rough: 0.9, ...paper, wet: ["#987246", "#806040", "#8c6a44", "#654e36", "#4a3826"], bare: "#c8a878", chip: ["#c8a878", "#6a4e30"], split: ["#2e2014", "#d2b283"] },
  "paper":          { clean: "#e4dfd3", aged: "#bda689", soaks: true, grain: "fibre", metal: 0, rough: 0.85, ...paper, wet: ["#d0c2ae", "#bda689", "#c4b092", "#8e7a5e", "#63533d"], bare: "#f2eee4", chip: ["#f2eee4", "#a89a80"], split: ["#4a4032", "#f6f2ea"] },   // and white board
  "cloth":          { clean: "#be7e44", keeps: 0.7, lift: 0.15, soaks: true, grain: "fibre", metal: 0, rough: 0.95, ...paper, wet: ["deep", "#5b3e28", "#664832", "#3e2a1c", "#33241a"], bare: "pale", chip: ["pale", "deep"], split: ["#1e1610", "pale"] },
  "leather":        { clean: "#7c4226", keeps: 0.7, lift: 0.15, soaks: true, grain: "fibre", metal: 0, rough: 0.7, ...paper, wet: ["#5e3422", "#452a1e", "#50301f", "#2c1c14", "#241610"], grip: "#2c1c14", dirt: "#2c2018", bare: "#c39a72", chip: ["#c39a72", "#3a2014"], split: ["#1a0f0a", "#b88a62"] },
  "glass":          { clean: "#ced8d6", keeps: 0.7, lift: 0.1, grain: "smooth", metal: 0, rough: 0.15, ...plastic, wet: ["#c4c8c0", "#b4b6a8", "#a8a898", "#8a8a7a", "#6e6c5c"], bare: "dull", chip: ["pale", "deep"], split: ["deep", "pale"] },
  "bone":           { clean: "#d8ccb0", keeps: 0.7, lift: 0.15, grain: "bone", metal: 0, rough: 0.5, ...paper, wet: ["#a08660", "#6e5636", "#7c6240", "#46341f", "#33251a"], bare: "pale", chip: ["pale", "deep"], split: ["#1e1610", "pale"] },
  "ceramic":        { clean: "#dcd6c6", aged: "#c4b898", grain: "smooth", metal: 0, rough: 0.3, ...plastic, bare: "#f0ece0", chip: ["#a8815c", "#6a4f38"], split: ["#3a3028", "#f4f0e6"] },
};
// What can dry onto a surface: [body, thick, the rim round it].
export const DRIED = {
  sap: ["#4a582a", "#282c1c", "#1f2216"], mud: ["#6e5a42", "#54432f", "#3c3022"], plaster: ["#dad4c6", "#ebe6da", "#706a60"], paint: ["#eeece2", "#e4e1d6", "#a8a498"],
  oil: ["#1a1512", "#0c0a09", "#302014"], food: ["#7c481e", "#3c2011", "#2a170c"], glue: ["#b08a4e", "#86643a", "#5e452a"], soap: ["#dfe3dc", "#eef0ea", "#8e968e"],
};

// One material in one colour, ready to paint: every answer above as red, green and blue.
const made = new Map();
export function material(name, colour) {
  const key = `${name} ${colour || ""}`; if (made.has(key)) return made.get(key);
  const m = MATERIALS[name]; if (!m) throw new Error(`the kit has no material "${name}". It has: ${Object.keys(MATERIALS).join(", ")}`);
  const clean = rgb(colour || m.clean), pale = faded(clean, 0.55, 0.5), deep = times(clean, 0.45), dull = faded(clean, 0.85, 0.2);
  // raw: what lies under the surface of wood. As orange as the wood itself, so that grey wood breaks grey.
  let raw = null; if (m.raw) { const [L, a, b] = lab(rgb(m.raw)), own = lab(clean), base = lab(rgb(m.clean)), k = Math.min(1, Math.hypot(own[1], own[2]) / Math.hypot(base[1], base[2])); raw = k > 0.9 ? rgb(m.raw) : unlab([L + (own[0] - L) * (1 - k) * 0.6, a * k, b * k]); }
  const read = (v) => (v === "pale" ? pale : v === "deep" ? deep : v === "dull" ? dull : v === "raw" ? raw : Array.isArray(v) ? v.map((w) => (Array.isArray(w) ? [w[0], rgb(w[1])] : read(w))) : rgb(v));
  const aged = m.aged ? rgb(m.aged) : faded(clean, m.keeps, m.lift), far = apart(clean, aged);
  // tired: light ageing, spread over a lot of surface, so it goes toward the aged colour but never further than an eye calls slight.
  const out = { name, clean, aged, tired: mix(clean, aged, Math.min(1, 0.076 / far)), sun: Array.isArray(m.sun) ? faded(clean, ...m.sun) : m.sun ? rgb(m.sun) : aged, scuff: Array.isArray(m.sun) ? faded(clean, ...m.sun) : aged, silvers: typeof m.sun === "string", soaks: !!m.soaks, metal: m.metal, rough: m.rough, rusts: !!m.rusts, grain: (n, big) => GRAIN[m.grain](clean, n, big) };
  for (const k of ["wet", "grip", "bare", "chip", "split", "dirt", "heat"]) out[k] = read(m[k]);
  made.set(key, out); return out;
}
