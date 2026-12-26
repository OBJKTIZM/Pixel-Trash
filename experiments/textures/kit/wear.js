// The eleven causes of wear, one rule each. kit.md says how to use them; this file is only for changing the kit.
// Everything is in millimetres on a flat patch: x to the right, y down the page. Every mark starts from a real feature of
// the patch and is measured by how many millimetres a point lies inside the mark's border: above 0 is in, below is out.
// Age moves that border, and how many marks there are. It never makes a mark fainter.
import { clamp, smooth, mix, times, rgb, material, apart, DRIED } from "./materials.js";

// ---------- noise ----------
function hash(x, y, s) {
  let h = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(s | 0, 1442695041)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
function noise(x, y, s) {
  const xi = Math.floor(x), yi = Math.floor(y), fx = smooth(0, 1, x - xi), fy = smooth(0, 1, y - yi);
  const a = hash(xi, yi, s), b = hash(xi + 1, yi, s), c = hash(xi, yi + 1, s), d = hash(xi + 1, yi + 1, s);
  return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
}
const fbm = (x, y, s) => noise(x, y, s) * 0.55 + noise(x * 2.3, y * 2.3, s + 1) * 0.3 + noise(x * 5.1, y * 5.1, s + 2) * 0.15;
const list = (v) => (v === undefined ? [] : Array.isArray(v) ? v : [v]);

// ---------- features ----------
// A feature is { at: [x, y], r }, a hole, rivet or point; { line: [[x, y], ...], r }, an edge, seam or ridge, r being half its width;
// or { area: [[x, y], ...] }, a closed shape. far() gives [mm outside it, below 0 when within; how far along it].
const isPoint = (v) => Array.isArray(v) && typeof v[0] === "number";
function lineFar(x, y, line) {
  let best = 1e9, s = 0, run = 0;
  for (let i = 0; i < line.length - 1; i++) {
    const [ax, ay] = line[i], dx = line[i + 1][0] - ax, dy = line[i + 1][1] - ay, len = Math.hypot(dx, dy) || 1e-6;
    const t = clamp(((x - ax) * dx + (y - ay) * dy) / (len * len)), d = Math.hypot(x - ax - dx * t, y - ay - dy * t);
    if (d < best) { best = d; s = run + len * t; }
    run += len;
  }
  return [best, s];
}
function within(x, y, ring) {
  let on = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [ax, ay] = ring[j], [bx, by] = ring[i];
    if ((ay > y) !== (by > y) && x < ax + ((y - ay) / (by - ay)) * (bx - ax)) on = !on;
  }
  return on;
}
const closed = (ring) => [...ring, ring[0]];
function far(f, x, y) {
  if (f.at) return [Math.hypot(x - f.at[0], y - f.at[1]) - (f.r || 0), Math.atan2(y - f.at[1], x - f.at[0]) * Math.max(f.r || 0, 4)];
  const [d, s] = lineFar(x, y, f.line || closed(f.area));
  return [f.area && within(x, y, f.area) ? -d : d - (f.r || 0), s];
}
const pointsOf = (f) => (f.at ? [f.at] : f.line || f.area);
const lengthOf = (line) => line.slice(1).reduce((s, p, i) => s + Math.hypot(p[0] - line[i][0], p[1] - line[i][1]), 0);
function walk(line, s) {                               // the point s millimetres along a line, and which way the line runs there
  for (let i = 0; i < line.length - 1; i++) {
    const dx = line[i + 1][0] - line[i][0], dy = line[i + 1][1] - line[i][1], len = Math.hypot(dx, dy) || 1e-6;
    if (s <= len || i === line.length - 2) { const t = Math.min(s / len, 1); return [line[i][0] + dx * t, line[i][1] + dy * t, dx / len, dy / len]; }
    s -= len;
  }
}
function part(line, from, to) {                        // a stretch of a line, between two shares of its length
  const all = lengthOf(line), a = from * all, b = to * all, out = [walk(line, a).slice(0, 2)]; let run = 0;
  for (let i = 0; i < line.length - 1; i++) { run += Math.hypot(line[i + 1][0] - line[i][0], line[i + 1][1] - line[i][1]); if (run > a + 0.01 && run < b - 0.01) out.push(line[i + 1]); }
  return [...out, walk(line, b).slice(0, 2)];
}
const nearest = (f, [x, y]) => (f.at ? f.at : walk(f.line || closed(f.area), lineFar(x, y, f.line || closed(f.area))[1]).slice(0, 2));   // the point of a feature closest to a place
const unit = ([x, y]) => { const l = Math.hypot(x, y) || 1; return [x / l, y / l]; };

// ---------- how a mark lies on the surface ----------
// q is one point: x, y; u, the size of things here; px, one dot of the texture in mm; m, the material; plain, its unworn colour.
const crisp = (q, e, soft = 0) => { const w = Math.max(q.px, soft); return clamp(0.5 + e / w); };
const rag = (q, s, k = 1) => ((fbm(q.x / (8 * q.u), q.y / (6 * q.u), s) - 0.5) * 8 + (noise(q.x / (1.5 * q.u), q.y / (1.5 * q.u), s + 5) - 0.5) * 1.5) * q.u * k;
// A colour laid on so that what is under it still shows: the shift the material itself makes, given to the print as well.
// Anything far from the material's own colour, a white letter or a steel strip, only gets as much darker or paler.
const shift = (c, m, to, k) => {
  const d = [to[0] - m.clean[0], to[1] - m.clean[1], to[2] - m.clean[2]], all = (d[0] + d[1] + d[2]) / 3, own = 1 - smooth(45, 110, Math.hypot(c[0] - m.clean[0], c[1] - m.clean[1], c[2] - m.clean[2]));
  return c.map((v, i) => clamp(v + (d[i] * own + all * (1 - own)) * k, 0, 255));
};
// Wet that went into the material: it darkens what is there, print too, and only a little of its own colour sits on top.
const soak = (c, m, to, own = 0.18) => mix([0, 1, 2].map((i) => c[i] * Math.min(1, to[i] / m.clean[i])), to, own);
// A thin layer with no border of its own: k is how thick it lies, 0 to 1. Soft patches of tone, darkest where thickest.
function film(c, q, k, tones, s) {
  if (k <= 0) return c;
  const u = q.u; let to = mix(tones[1], tones[2], smooth(0.35, 0.65, fbm(q.x / (9 * u), q.y / (6 * u), s + 20)));
  to = mix(to, tones[3], smooth(0.45, 0.75, fbm(q.x / (7 * u), q.y / (5 * u), s + 23)) * 0.8 * k);
  return mix(c, q.m.soaks ? soak(c, q.m, to) : to, k);
}
// What water leaves: a narrow stain outside the border, two tones in patches, the thickest well inside, and a line where it dried.
function deposit(c, q, e, tones, s, { line = 1, halo = 1.6, thick = 8, thinly = 0, hides = !q.m.soaks, blend = hides && q.m.soaks ? 0.12 : 0.03 } = {}) {
  const u = q.u, [thin, one, two, deep, rim] = tones, loose = Math.max(thinly, smooth(0.3, 0.62, fbm(q.x / (13 * u), q.y / (10 * u), s + 30))), h = halo * u ** 0.5 * (1.3 + 3.4 * loose);   // loose: some of a border is sharp, more of it breaks up over a few mm
  if (e < -h) return c;
  if (c[0] + c[1] + c[2] > thin[0] + thin[1] + thin[2]) c = mix(c, thin, smooth(-h, 0, e + (noise(q.x / 1.7 / u, q.y / 1.7 / u, s + 31) - 0.5) * h * 0.5) * 0.62);   // never lightens an older mark
  let body = mix(one, two, smooth(-blend, blend, fbm(q.x / (7 * u), q.y / (5 * u), s + 20) - 0.53));
  body = mix(body, deep, smooth(0, 0.02 + blend, fbm(q.x / (10 * u), q.y / (7 * u), s + 23) - 0.62 + 0.13 * smooth(0, thick * 2.5 * u, e - thick * 0.4 * u)) * 0.88);
  body = times(body, 0.88 + noise(q.x / 1.2 / u, q.y / 1.2 / u, s + 26) * 0.24);
  if (!hides) { body = soak(c, q.m, body); }
  c = mix(c, body, crisp(q, e + (noise(q.x / 0.9 / u, q.y / 0.9 / u, s + 32) - 0.5) * 3.2 * u * loose, 0.9 + 4 * u * loose) * (0.97 - thinly * (0.2 + 0.45 * smooth(0.35, 0.7, noise(q.x / (15 * u), q.y / (2.2 * u), s + 33)))));
  const w = Math.max(1.1 * u ** 0.5, q.px * 1.1), uneven = smooth(0.25, 0.55, noise(q.x / (9 * u), q.y / (9 * u), s + 28));
  return mix(c, hides ? rim : soak(c, q.m, rim), (1 - smooth(w * 0.45, w, Math.abs(e - w * 0.6))) * line * (0.45 + 0.5 * uneven) * (1 - 0.8 * loose));
}
const THIN = ["sap", "soap"], SOAKS = ["sap", "oil", "food"];   // these dry as a film you can see through; these go into board, cloth and wood
// Damp doesn't stop at a border: a few faint freckles lie further out, thinning with distance. out: mm past the border; to: how far they go.
function freckles(c, q, out, to, tones, s) {
  if (out <= 0 || out > to) return c;
  const near = 1 - out / to, e = specks(q, s, 2.8 * q.u, 0.34 * near * smooth(0.35, 0.6, fbm(q.x / (16 * q.u), q.y / (12 * q.u), s + 9)));
  return mix(c, mix(tones[0], tones[1], 0.55), crisp(q, e, 0.9) * 0.8);
}
const inks = (w, m) => { const g = w.colour && list(w.colour).map(rgb); return g ? [g[0], g[1] || g[0], g[2] || g[1] || g[0], g[3] || times(g[1] || g[0], 0.6), g[4] || times(g[1] || g[0], 0.5)] : w.stuff ? stuffed(w.stuff) : m.wet; };
const stuffed = (name) => { const d = DRIED[name]; if (!d) throw new Error(`nothing called "${name}" dries here. The kit has: ${Object.keys(DRIED).join(", ")}`); const [a, b, r] = d.map(rgb); return [mix(a, b, 0.3), a, mix(a, b, 0.5), b, r]; };

// ---------- the ten causes ----------
// begins: the age a cause starts at, unless a mark says so with `begins`. set() runs once and works out what lies where;
// it hands back a painter. g is how far the mark has grown, 0 to 1. t.born(i) is how far one small part of it has grown.
// On a stretch of a line a mark runs out toward the two ends instead of being cut off there.
const tapered = (w, from) => { if (!w.stretch) return () => 1; const all = lengthOf(from.line); return (s) => smooth(0, 0.3, Math.min(s / all, 1 - s / all)); };
const CAUSES = {
  // 0. The material itself, gone tired: { from, share }. Patches gather round the feature it names, or along the top and the edges, and grow
  // until they fill their share of the patch. A shift, not a coat: grain and print stay readable. Outdoors, paler streaks the sun made run through it.
  aged: { begins: 0.1, set(w, t) {
    const from = t.where(w.from), [x0, y0, wide, high] = t.box, size = Math.sqrt(wide * high), u = t.u, [gx, gy] = t.grain, [dx, dy] = t.down, edge = t.where("outline");
    const reach = (x, y) => (t.wraps ? Math.min(far(from, x, y)[0], far(from, x - wide, y)[0], far(from, x + wide, y)[0]) : far(from, x, y)[0]);
    const near = (x, y) => (from ? Math.max(0, reach(x, y)) / size * 3 : Math.min((x * dx + y * dy - t.high) / (t.low - t.high) * 0.9, far(edge, x, y)[0] / size * 3));
    // On a side that goes all the way round, the pattern is led over into its own beginning, so the join doesn't show.
    const round = (f) => (x, y) => { const k = t.wraps ? smooth(0.86, 1, (x - x0) / wide) : 0; return k ? f(x, y) * (1 - k) + f(x - wide, y) * k : f(x, y); };
    const fine = Math.max(0.9 * u, t.px * 1.3), streak = (x, y) => noise((x * gx + y * gy) / (16 * u), (y * gx - x * gy) / fine, t.seed + 9);
    const height = round((x, y) => (fbm(x / (42 * u), y / (30 * u), t.seed) - 0.5) * 1.5 + (streak(x, y) - 0.5) * 0.26 + (noise(x / (2 * fine), y / (2 * fine), t.seed + 5) - 0.5) * 0.2), pale = round((x, y) => noise((x * gx + y * gy) / (11 * u), (y * gx - x * gy) / fine, t.seed + 21) * (0.6 + 0.5 * noise(x / (14 * u), y / (14 * u), t.seed + 10)));
    const all = []; for (let i = 0; i < 700; i++) { const x = x0 + t.r(i, 1) * wide, y = y0 + t.r(i, 2) * high; if (t.within(x, y)) all.push(height(x, y) - near(x, y)); }
    all.sort((a, b) => b - a); const share = clamp((w.share ?? t.aged) * t.g), level = share > 0 ? all[Math.min(all.length - 1, Math.floor(all.length * share))] : 1e9;
    return (c, q) => {
      const off = near(q.x, q.y) + level; if (off > 1.23) return c; const h = height(q.x, q.y) - off; if (h < -0.24) return c;   // it thins out through fine streaks, so it has a place but no outline
      const k = smooth(-0.24, 0.14, h) * 1.12; c = shift(c, q.m, w.colour ? rgb(w.colour) : q.m.tired, k);
      return t.lived === "indoors" ? c : mix(c, shift(q.plain, q.m, w.colour ? mix(rgb(w.colour), q.m.clean, -0.4) : q.m.scuff, 1), smooth(0.72, 0.8, pale(q.x, q.y)) * k * 0.8);
    };
  } },
  // 1. Weather. Faded from the side that faced the sun: { from, reach }, and dirt splashed up from the low side: { dirt }.
  outdoors: { begins: 0.1, set(w, t) {
    const [dx, dy] = t.down, from = t.where(w.from), shade = t.where(w.shade), reach = (w.reach ?? 0) * t.g, dirt = (w.dirt || 0) * t.g;
    const [gx, gy] = t.grain, silver = (x, y) => noise((x * gx + y * gy) / 90, (y * gx - x * gy) / 1.4, t.seed + 12);   // wood turns grey line by line along its grain, and all of it in the end
    return (c, q) => {
      const low = t.up(q.x, q.y), high = t.low - t.high - low;
      if (reach) {
        let e = reach - (from ? far(from, q.x, q.y)[0] : high) + rag(q, t.seed, 2.4); if (shade) e = Math.min(e, far(shade, q.x, q.y)[0] + rag(q, t.seed + 3, 0.2));
        c = mix(c, shift(q.plain, q.m, times(w.colour ? rgb(w.colour) : q.m.sun, 0.95 + 0.1 * noise(q.x / 2, q.y / 2, t.seed + 8)), 1), crisp(q, e, 13 * q.u) * (q.m.silvers ? smooth(-0.1, 0.35, t.g - 0.65 * silver(q.x, q.y)) : 0.94));
      }
      if (dirt) c = mix(c, times(q.m.name === "rubber" ? [92, 74, 53] : q.m.dirt, 1.15), crisp(q, specks(q, t.seed + 40, 5 * q.u, 0.95 - low / dirt), 0.6) * 0.9);
      return c;
    };
  } },
  // 2. Stood in wet: { deep }, measured up from the lowest point; or { from, deep }, measured from an edge it crept in from.
  stood: { begins: 0.25, set(w, t) {
    const [dx, dy] = t.down, from = t.where(w.from), deep = w.deep * t.g, beyond = (w.spots ?? 0.3) * deep;
    return (c, q) => {
      const side = q.x * -dy + q.y * dx, u = q.u, h = from ? far(from, q.x, q.y)[0] : t.up(q.x, q.y); if (h > deep * 2.6 + beyond + 12 * u) return c;
      if (w.spots !== 0) c = freckles(c, q, h - deep, deep * 1.6 + 6 * u, inks(w, q.m), t.seed + 70);
      if (w.as === "tide" || (q.m.soaks && w.as !== "crust")) {   // it drained or soaked away: a soft body, thinner toward the smooth line where it stopped
        const s = from ? far(from, q.x, q.y)[1] : side, b = Math.min(deep, 40 * u), top = deep + (noise(s / (24 * u), 1, t.seed) - 0.5) * b * 0.5 + (noise(s / (6 * u), 2, t.seed + 1) - 0.5) * b * 0.12, tones = inks(w, q.m), k = clamp(h / Math.max(top, 0.1));
        c = film(c, q, (1 - smooth(top - 1.6 * u, top, h)) * (0.92 - 0.42 * k), q.m.soaks ? [tones[0], mix(tones[1], tones[3], 1 - k), mix(tones[2], tones[3], 1 - k * 1.1), tones[3], tones[4]] : tones, t.seed + 60);
        for (const [o, much] of [[top, 0.5], [top * 0.6 + (noise(s / (15 * u), 5, t.seed + 7) - 0.5) * 0.3 * b, 0.22]]) c = mix(c, q.m.soaks ? soak(c, q.m, tones[3], 0.3) : tones[4], (1 - smooth(0.3 * u, 1.7 * u, Math.abs(h - o + 0.6 * u))) * much * (0.4 + 0.6 * noise(s / (13 * u), o, t.seed + 9)));
        return c;
      }
      const wave = (noise((from ? far(from, q.x, q.y)[1] : side) / (18 * u), 1, t.seed) - 0.5) * Math.min(deep * 0.45, 12 * u) + rag(q, t.seed + 2, Math.min(0.8, deep / 32 / u));
      let e = deep - h + wave;
      if (e < 0 && beyond) e = Math.max(e, specks(q, t.seed + 40, 7 * u, 0.75 * (1 + e / beyond)), specks(q, t.seed + 50, 3.5 * u, 0.4 * (1 + e / beyond)));
      if (e < -3 * u) return c;
      c = deposit(c, q, e, inks(w, q.m), t.seed + 60, { thick: 9 });
      for (const k of [0.45, 0.72]) {                  // the lines it left when it stood lower, or when the object was younger
        const o = deep * k - h + wave * 0.8 + (noise(q.x / (9 * u), q.y / (9 * u), t.seed + 90 + k * 9) - 0.5) * 2 * u, on = noise(side / (14 * u), k * 7, t.seed + 97);
        if (deep > 16 * u) c = mix(c, inks(w, q.m)[4], (1 - smooth(0.4 * u, Math.max(1.1 * u, q.px), Math.abs(o))) * smooth(0.4, 0.6, on) * 0.6);
      }
      return c;
    };
  } },
  // 3. Ran down from a hole, a bolt, a rim or a seam: { from, length, wide, runs, ring }. ring is the stain round where it started.
  ran: { begins: 0.2, set(w, t) {
    const from = t.need(w), [dx, dy] = t.down, across = (p) => p[0] * -dy + p[1] * dx, along = (p) => p[0] * dx + p[1] * dy, u = t.u, r = from.r || 0;
    const pts = pointsOf(from), ls = pts.map(across), l0 = from.at ? ls[0] - (w.wide ?? r * 2 + 3 * u) / 2 : Math.min(...ls), l1 = from.at ? ls[0] + (w.wide ?? r * 2 + 3 * u) / 2 : Math.max(...ls);
    const n = w.runs ?? Math.max(2, Math.round((l1 - l0) / (from.at ? 3.2 * u : 14 * u))), runs = [];
    for (let i = 0; i < n; i++) {
      const g = t.born(i, 0.55); if (g <= 0) continue;
      const k = (i + 0.2 + 0.6 * t.r(i, 1)) / n, l = l0 + (l1 - l0) * k, mid = from.at ? 1 - 0.65 * Math.abs(2 * k - 1) ** 1.6 : 1;
      let top = from.at ? along(from.at) : -1e9;
      if (!from.at) for (let j = 0; j < pts.length - 1; j++) { const a = ls[j], b = ls[j + 1]; if ((a - l) * (b - l) <= 0 && a !== b) top = Math.max(top, along(pts[j]) + ((along(pts[j + 1]) - along(pts[j])) * (l - a)) / (b - a)); }
      if (top > -1e8) runs.push({ l, top, len: w.length * mid * (0.3 + 0.7 * t.r(i, 2)) * g, full: mid * (0.3 + 0.7 * t.r(i, 2)), w: (0.7 + 1.9 * t.r(i, 3) ** 1.5) * u * (w.thick || 1) * (0.6 + 0.4 * g), i });
    }
    const most = Math.max(...runs.map((s) => s.full)) * 0.9; for (const s of runs) s.len /= most;   // the longest one runs its whole length; the tenth more is its thinning tip
    const ring = (w.ring ?? (from.at ? r * 0.7 + 2 * u : 0)) * t.g;
    return (c, q) => {
      const l = across([q.x, q.y]), a = along([q.x, q.y]); let e = -1e9, spent = 1; const sway = from.at ? (noise((a - along(from.at)) / (26 * u), 9, t.seed + 6) - noise(0, 9, t.seed + 6)) * 9 * u : 0;
      if (q.m.metal > 0.3 || q.m.rusts) c = freckles(c, q, far(from, q.x, q.y)[0] - ring, w.length * 0.8 * t.g, inks(w, q.m), t.seed + 70);
      if (ring) e = ring - Math.max(0, far(from, q.x, q.y)[0]) + rag(q, t.seed, Math.min(1, ring / 5 / u));
      for (const s of runs) {
        const d = a - s.top, k = d / s.len; if (k < 0 || k > 1) continue;
        const joined = from.at ? 2 * u * Math.max(0, 1 - d / (w.length * 0.5 * t.g)) : 0;   // together where they start, apart further down
        const half = (s.w + joined) * (1 - k) ** 0.45 * (0.6 + 0.8 * noise(d / (6 * u), s.i, t.seed + 4)), f = half - Math.abs(l - s.l - sway - (noise(d / (20 * u), s.i, t.seed + 5) - 0.5) * 4 * u);
        if (f > e) { e = f; spent = 1 - k; }
      }
      if (e < -2 * u) return c;
      const m = inks(w, q.m); return deposit(c, q, e, spent > 0.45 ? m : [m[0], mix(m[1], m[0], (0.45 - spent) * 0.9), m[2], m[1], m[1]], t.seed + 60, { line: 0.5 * spent, halo: 1.2, thick: 5 });
    };
  } },
  // 4. Crept out of a seam, a joint, or round a rivet: { from, reach }. Uneven fingers; rust on steel, dirt elsewhere; as: "dirt" makes it dirt.
  crevice: { begins: 0.1, set(w, t) {
    const from = t.need(w), reach = w.reach * t.g, stretch = tapered(w, from), line = from.line, all = line && lengthOf(line), open = line && !w.stretch ? [line[0], line[line.length - 1]].map((p) => t.within(...p) && far(t.where("outline"), ...p)[0] > 3) : [];
    const soft = Math.min(all * 0.3, reach * 0.8), taper = (s) => stretch(s) * (open[0] ? smooth(0, soft, s) : 1) * (open[1] ? smooth(0, soft, all - s) : 1);   // a seam that ends in the middle of a face thins out there
    return (c, q) => {
      const [d0, s] = far(from, q.x, q.y), d = Math.max(0, d0), u = q.u; if (d > reach * 4 + 3 * u) return c;
      const finger = noise(s / (6 * u), d / (14 * u), t.seed) ** 1.4, here = 0.5 + 0.6 * smooth(0.3, 0.6, noise(s / (20 * u), 3, t.seed + 2)), wet = w.as !== "dirt" && (w.colour || q.m.rusts || q.m.metal > 0.3);
      if (wet) c = freckles(c, q, d - reach * 0.5, reach * 3, inks(w, q.m), t.seed + 70);
      const solid = Math.min(reach, 11 * u), tip = noise(s / (3.5 * u), d / (30 * u), t.seed + 1) ** 3;   // past a cm or so it goes on only in thin fingers, so a long reach never fills an arch
      let e = taper(s) * (solid * here * (0.4 + finger * 1.2) + (reach - solid) * tip * 2) - d - (from.r || 0) * (1 - taper(s)) + rag(q, t.seed + 4, Math.min(0.9, reach / 14 / u));
      if (wet && e < 0) e = Math.max(e, specks(q, t.seed + 40, 3.2 * u, 0.55 * here * (1.5 - d / reach)));
      if (wet && t.base.rusts && !q.m.rusts && !w.colour) return mix(c, t.base.wet[1], crisp(q, e, 3 * u) * 0.4 * noise(q.x / (3 * u), q.y / (12 * u), t.seed + 11));   // what doesn't rust is only stained by the rust beside it
      if (wet) return deposit(c, q, e, inks(w, q.m), t.seed + 60, { thick: 5, line: 0.6 });
      return mix(c, times(w.colour ? rgb(list(w.colour)[0]) : q.m.dirt, 0.9 + 0.2 * noise(q.x / u, q.y / u, t.seed + 7)), crisp(q, e, 0.8) * 0.94);
    };
  } },
  // 5. Heat, as bands in a fixed order out from the hot end: { from, reach }.
  heat: { begins: 0.35, set(w, t) {
    const from = t.need(w), reach = w.reach * (t.g > 0 ? 0.65 + 0.35 * t.g : 0);   // a burn happens at once, then creeps
    return (c, q) => {
      const d = Math.max(0, far(from, q.x, q.y)[0]), u = q.u, k = 1 - (d + rag(q, t.seed, 0.55)) / (reach * (0.55 + 0.6 * smooth(0.25, 0.65, noise(q.x / (22 * u), q.y / (22 * u), t.seed + 3))));   // further in some places than others, so no even rings
      if (k < -0.1) return c;
      const h = q.m.heat; let hue = h[0][1]; for (let i = 1; i < h.length; i++) hue = mix(hue, h[i][1], smooth(h[i][0] - 0.05, h[i][0] + 0.05, k));
      if (q.m.metal < 0.3) { const b = noise(q.x / (2.2 * u), q.y / (2.2 * u), t.seed + 9); hue = times(hue, b > 0.62 && k > 0.35 ? 1.75 : 0.85 + 0.3 * b); }   // blisters
      return mix(c, hue, crisp(q, k * reach, 3.5 * u) * 0.95);
    };
  } },
  // 6. Something wet landed and dried: { at, size, stuff }, or along an edge: { from, reach, stuff }. drips: how far it ran.
  dried: { begins: 0.2, set(w, t) {
    const from = t.need(w), u = t.u, reach = (w.reach ?? w.size) * (0.45 + 0.55 * t.g), tones = w.colour ? inks(w) : stuffed(w.stuff || "mud"), small = from.at && !from.r, taper = tapered(w, from);
    const drip = w.drips ? CAUSES.ran.set({ ...w, from: { at: small ? from.at : pointsOf(from)[0], r: reach * 0.6 }, length: w.drips + reach, wide: reach * 1.3, ring: 0, colour: tones, thick: 1.3 }, t) : null;
    return (c, q) => {
      if (drip) c = drip(c, q);
      const [d, s] = far(from, q.x, q.y); if (d > reach * 1.7 + 4 * u) return c;
      // Along an edge it lies in smears that lean the way the object moved; from a point it is a splash with lobes.
      if (w.as === "smear") {                          // wiped along: thick where it lies against the feature, thinning in streaks to nothing
        const [wx, wy] = unit(w.way || (from.line ? walk(from.line, s).slice(2) : t.grain)), a = q.x * wx + q.y * wy, b = q.y * wx - q.x * wy;
        const thick = taper(s) * (0.7 + 0.5 * smooth(0.25, 0.7, noise(s / (30 * u), 1, t.seed))) - Math.max(0, d) / reach, streak = noise(a / (20 * u), b / (1.3 * u), t.seed + 2) * 0.6 + noise(a / (7 * u), b / (0.7 * u), t.seed + 3) * 0.4;
        return film(c, SOAKS.includes(w.stuff) ? q : { ...q, m: { ...q.m, soaks: false } }, smooth(0, 0.42, thick * 1.7 - streak * 0.75 + 0.12) * clamp(0.3 + thick * 0.75), tones, t.seed + 60);
      }
      if (w.as === "thick") {                          // laid on: a clean edge, a shadow at its foot, a lit and a shaded side, and the strokes of whatever spread it
        if (d > reach * 1.7) return c; const [wx, wy] = unit(w.way || t.grain), stroke = (x, y) => (["paint", "glue"].includes(w.stuff) ? 0.5 : noise((x * wx + y * wy) / (26 * u), (y * wx - x * wy) / (1.5 * u), t.seed + 5));
        const lie = (x, y) => { const [d, s] = far(from, x, y); return reach * (small ? 0.7 + 0.6 * noise((s / 4) * 1.6 + 9, 1, t.seed) : Math.min(1, taper(s) * 1.6) * (0.45 + 0.75 * noise(s / (9 * u), 1, t.seed))) - Math.max(d, 0) + (stroke(x, y) - 0.5) * Math.min(reach * 0.6, 7 * u) + (noise(x / (2.5 * u), y / (2.5 * u), t.seed + 6) - 0.5) * u; };
        let e = lie(q.x, q.y); if (w.specks !== 0) e = Math.max(e, specks(q, t.seed + 40, 7 * u, 0.3 * (1.7 - d / reach)));
        if (e < -1.5 * u) return c; c = mix(c, times(c, 0.45), crisp(q, e + 0.7 * u, 0.9 * u) * 0.55);
        const up = clamp((lie(q.x, q.y + 0.8 * u) - lie(q.x, q.y - 0.8 * u)) / (3.2 * u), -1, 1) * (1 - smooth(1.5 * u, 4 * u, e)), k = stroke(q.x, q.y);
        return mix(c, times(mix(tones[1], tones[3], smooth(0.25, 0.75, k)), 1 + 0.16 * up - 0.2 * smooth(0.68, 0.85, k) - 0.1 * smooth(0.3, 0.15, k)), crisp(q, e));
      }
      const lobes = small ? 0.72 + 0.6 * noise((s / 4) * 1.6 + 9, 1, t.seed) : taper(s) * (0.4 + 1.0 * smooth(0.2, 0.8, noise(s / (20 * u), 1, t.seed)));
      let e = reach * lobes - Math.max(d, small ? 0 : -1e9) + rag(q, t.seed + 2, Math.min(1.1, reach / 13 / u));
      if (e < 0 && w.specks !== 0) e = Math.max(e, specks(q, t.seed + 40, 4.5 * u, 0.42 * (1.6 - d / reach)));
      return deposit(c, q, e, tones, t.seed + 60, { halo: 0.7, thick: 5, thinly: THIN.includes(w.stuff) ? 1 : 0, hides: !SOAKS.includes(w.stuff) || !q.m.soaks });
    };
  } },
  // 7. Split along the grain from a hole, a rivet or an end: { from, to } or { from, length }, wide. both: it runs both ways. fork: 0, no branch. lost: the rivet it starts from fell out.
  split: { begins: 0.35, set(w, t) {
    const u = t.u, from = t.need(w), end = typeof w.to === "string" ? t.where(w.to) : null, a = from.at || walk(from.line || closed(from.area), lengthOf(from.line || closed(from.area)) * (w.where ?? 0.5)), to = (end ? nearest(end, a) : w.to) || [a[0] + t.grain[0] * w.length, a[1] + t.grain[1] * w.length], cracks = [];
    const grow = (a, to, wide, g, s) => {
      const len = Math.hypot(to[0] - a[0], to[1] - a[1]) * g, [dx, dy] = unit([to[0] - a[0], to[1] - a[1]]), n = Math.max(3, Math.round(len / (4 * t.u))), path = [];
      for (let i = 0; i <= n; i++) { const k = (i / n) * len, off = i ? (noise(k / (5 * t.u), s, t.seed) - 0.5) * 3.2 * t.u : 0; path.push([a[0] + dx * k - dy * off, a[1] + dy * k + dx * off]); }
      const xs = path.map((p) => p[0]), ys = path.map((p) => p[1]), room = wide / 2 + 3 * t.u; cracks.push({ path, len: lengthOf(path), wide: wide * (0.5 + 0.5 * g), box: [Math.min(...xs) - room, Math.max(...xs) + room, Math.min(...ys) - room, Math.max(...ys) + room] });
      return path;
    };
    if (t.g > 0) for (const s of w.both ? [1, -1] : [1]) {
      const path = grow(a, s > 0 ? to : [2 * a[0] - to[0], 2 * a[1] - to[1]], (w.wide || 1.6) * (s > 0 ? 1 : 0.8), t.g * (s > 0 ? 1 : 0.6), s);
      if (w.fork !== 0 && t.g > 0.45) { const b = path[Math.floor(path.length * 0.4)], [dx, dy] = unit([to[0] - a[0], to[1] - a[1]]), l = lengthOf(path) * 0.45, k = 0.16 * (t.r(3, 3) > 0.5 ? 1 : -1); grow(b, [b[0] + s * (dx - dy * k) * l, b[1] + s * (dy + dx * k) * l], (w.wide || 1.6) * 0.6, 1, s + 5); }
    }
    const own = w.colour && list(w.colour).map(rgb);
    return (c, q) => {
      const gap = own ? own[0] : q.m.split[0], lip = own?.[1] || q.m.split[1];
      if (w.lost && from.r) { const d = far(from, q.x, q.y)[0]; c = mix(c, times(q.plain, 0.55), crisp(q, 1.4 * u - d, 1) * 0.6); c = mix(c, q.m.metal ? [30, 21, 15] : gap, crisp(q, 0.3 - d)); }
      if (!(q.m.metal > 0.3 && t.base.metal < 0.3)) for (const k of cracks) {   // it passes under a rivet
        if (q.x < k.box[0] || q.x > k.box[1] || q.y < k.box[2] || q.y > k.box[3]) continue;
        const [d, s] = lineFar(q.x, q.y, k.path); if (d > k.wide / 2 + 3 * q.u) continue;
        const half = Math.max((k.wide / 2) * (1 - (s / k.len) ** 1.6), s < k.len - 0.1 ? q.px * 0.42 : 0), side = walk(k.path, s), over = (q.x - side[0]) * -side[3] + (q.y - side[1]) * side[2];
        c = mix(c, lip, over > 0 ? crisp(q, half + Math.max(0.8 * q.u, q.px * 0.8) * (0.3 + noise(s / 3 / q.u, 4, t.seed)) - d, 0.5) * 0.85 : 0);
        c = mix(c, gap, crisp(q, half - d));
      }
      return c;
    };
  } },
  // 8. Rubbed or held: { on, wide }. as: "bare" (rubbed through, the default), "grip" (dark grease), "bright" (sharpened or polished, unbroken).
  rubbed: { begins: 0, set(w, t) {
    const from = t.need(w), wide = (w.wide ?? (from.area ? 0 : 2)) * (0.35 + 0.65 * t.g), u = t.u, taper = from.at ? () => 1 : tapered(w, from), r = from.area ? 0 : from.r || 0, [gx, gy] = t.grain;
    return (c, q) => {
      const [d0, s] = far(from, q.x, q.y); if (d0 > wide + 7 * u) return c;
      if (w.as === "grip") {                           // follows the grain, and is wiped away again in places
        const v = q.x * -gy + q.y * gx, h = q.x * gx + q.y * gy, streak = noise(h / (24 * u), v / (1.7 * u), t.seed);
        const wiped = fbm(h / (13 * u), v / (6 * u), t.seed + 5), e = Math.min(wide - d0 + (streak - 0.5) * 12 * u * (w.ragged ?? 1) + rag(q, t.seed + 2, 0.7) - (1 - t.g) * 5 * u, (0.38 + 0.42 * t.g - wiped) * 40 * u);
        const own = clamp((q.plain[0] + q.plain[1] + q.plain[2]) / (q.m.clean[0] + q.m.clean[1] + q.m.clean[2]), 0.3, 1.4);   // the grain still shows through
        return mix(c, times(w.colour ? rgb(w.colour) : q.m.grip, own * (0.9 + 0.4 * streak)), crisp(q, e, 8 * u) * (q.m.metal ? 0.6 : 0.8));
      }
      if (from.area) {                                 // a face or an end worn through: bare in a patch that eats in from its border
        const e = Math.min(-d0, (fbm(q.x / (6 * u), q.y / (5 * u), t.seed) - 0.78 + 0.62 * t.g) * 26 * u);
        return bare(c, q, e, w, t);
      }
      // The feature's own half width wears along with it. Broken into dashes that join up as it ages, but never all the way.
      const full = (wide + r) * taper(s), keep = smooth(0.64 - 0.3 * t.g, 0.74 - 0.3 * t.g, fbm(s / (13 * u), 1, t.seed));
      const half = w.as === "bright" ? full * (0.6 + 0.75 * noise(s / (9 * u), 2, t.seed)) : full * (keep * (0.35 + 1.1 * noise(s / (4 * u), 2, t.seed + 1)) - 0.25 * (1 - keep)) + (noise(q.x / u, q.y / u, t.seed + 6) - 0.5) * Math.min(full, 2 * u) * 0.7;
      return bare(c, q, half - Math.max(0, d0 + r), w, t);
    };
  } },
  // 9. Knocked: { hits: [[x, y, size], ...] } or { on, count, size }. cut: how deep a hit on the edge bites a piece out.
  knocked: { begins: 0.05, set(w, t) {
    const u = t.u, own = w.colour && list(w.colour).map(rgb), hits = [], add = (x, y, size, i, cut) => { const g = t.born(i, 0.7); if (g <= 0) return; const dirs = []; for (let k = 0; k < 6; k++) { const a = ((k + t.r(i, k + 9) * 0.8) / 6) * 6.283; dirs.push([Math.cos(a), Math.sin(a), 0.75 + 0.6 * t.r(i, k + 19)]); } hits.push({ x, y, r: (size / 2) * (0.65 + 0.35 * g), dirs, dull: w.count && t.r(i, 41) > 0.72, lean: (t.r(i, 40) - 0.5) * 0.9, s: cut && far(t.where("outline"), x, y)[1], cut: cut * (0.6 + 0.4 * g) }); };
    list(w.hits).forEach((h, i) => add(h[0], h[1], h[2] ?? w.size ?? 3 * u, i, h[3] ?? w.cut ?? 0));
    if (w.count) {
      const on = t.need(w), line = on.line || (on.area ? closed(on.area) : null), all = line && lengthOf(line);
      for (let i = 0; i < w.count; i++) {
        let p; if (on.area) p = t.inside(on.area, i); else if (line) { const [x, y, dx, dy] = walk(line, all * ((i + t.r(i, 4)) / w.count)), k = (t.r(i, 5) - 0.5) * (w.wide || 1.5 * u); p = [x - dy * k, y + dx * k]; } else { const a = t.r(i, 4) * 6.283, k = Math.sqrt(t.r(i, 5)) * (w.wide ?? (w.size ?? 3 * u) * Math.sqrt(w.count) * 0.9) + (on.r || 0); p = [on.at[0] + Math.cos(a) * k, on.at[1] + Math.sin(a) * k]; }
        add(p[0], p[1], (w.size ?? 3 * u) * (0.5 + t.r(i, 6)), w.count > 1 ? (i * 7) % w.count : 0, w.cut || 0);
      }
    }
    const paint = (c, q) => {
      const [inside, edge] = own ? [own[0], own[1] || times(own[0], 0.5)] : q.m.chip;
      for (const h of hits) {
        const x = q.x - h.x, y = q.y - h.y; if (Math.abs(x) + Math.abs(y) > h.r * 3 + 5 * u + h.cut * 2) continue;
        if (h.cut) { const e = bite(h, q); c = mix(c, edge, crisp(q, 2.4 * u ** 0.5 - e, 1.6) * 0.22); c = mix(c, inside, crisp(q, 0.9 * u ** 0.5 - e, 0.6)); continue; }
        const e = h.r - Math.max(...h.dirs.map(([a, b, k]) => (x * a + y * b) * k)) + (noise(q.x / u, q.y / u, t.seed + 3) - 0.5) * 1.7 * u, rim = Math.max(0.7 * u ** 0.5, q.px * 0.7);
        c = mix(c, edge, crisp(q, e + rim * (1 + 0.6 * Math.sign(y)), 0.5) * (q.m.metal > 0.3 ? 0.5 : 0.8));
        c = mix(c, h.dull ? edge : inside, crisp(q, e, 0.4) * (h.dull ? 0.7 : 0.95));
      }
      return c;
    };
    const rimLine = t.where("outline");               // a V out of the outline, leaning and ragged: mm of material left before it
    const bite = (h, q) => { if (Math.hypot(q.x - h.x, q.y - h.y) > h.r + h.cut * 2 + 6 * u) return 9; const [d, s] = far(rimLine, q.x, q.y); return (Math.abs(s - h.s - d * h.lean) / h.r + d / h.cut - 1 + (noise(s / 1.7, d / 1.7, t.seed + h.s) - 0.5) * 0.5) * Math.min(h.r, h.cut) * 0.8; };
    paint.left = hits.some((h) => h.cut) ? (q) => hits.reduce((m, h) => (h.cut ? Math.min(m, bite(h, q)) : m), 9) : null;
    return paint;
  } },
  // 10. Dragged: scratches one way: { on, wide, count, long, way }. way is the direction, along the grain if not given.
  dragged: { begins: 0, set(w, t) {
    const from = t.need(w), u = t.u, line = from.line || (from.area ? null : [from.at, from.at]), marks = [], way = unit(w.way || t.grain), n = w.count ?? 16;
    for (let i = 0; i < n; i++) {
      if (t.born(i, 0.85) <= 0) continue;
      let p; if (from.area) p = t.inside(from.area, i); else { const [x, y, dx, dy] = walk(line, lengthOf(line) * ((i + t.r(i, 1)) / n)), k = t.r(i, 2) * (w.wide || 6 * u) * (t.within(x - dy * 2, y + dx * 2) ? 1 : -1); p = [x - dy * k, y + dx * k]; }
      const a = Math.atan2(way[1], way[0]) + (t.r(i, 3) - 0.5) * 0.3, l = (w.long || 14 * u) * (0.3 + 0.9 * t.r(i, 4));
      marks.push([p[0] - (Math.cos(a) * l) / 2, p[1] - (Math.sin(a) * l) / 2, Math.cos(a), Math.sin(a), l, (0.16 + 0.3 * t.r(i, 5) ** 2) * u ** 0.5, t.r(i, 6) > 0.35]);
    }
    return (c, q) => {
      for (const [x, y, dx, dy, l, half, pale] of marks) {
        const s = (q.x - x) * dx + (q.y - y) * dy; if (s < 0 || s > l) continue;
        const off = (q.x - x) * -dy + (q.y - y) * dx - Math.sin((s / l) * 3.1) * 0.4 * u, h = half * Math.min(1, s / 2, (l - s) / 5); if (Math.abs(off) > 2 * u) continue;
        c = mix(c, times(c, 0.55), clamp(crisp(q, h - Math.abs(off - half * 1.6))) * 0.5 * Math.min(1, (2.4 * h) / q.px));
        c = mix(c, pale ? (w.colour ? rgb(w.colour) : q.m.bare) : times(q.plain, 0.5), crisp(q, h - Math.abs(off)) * Math.min(1, (3.2 * h) / q.px));
      }
      return c;
    };
  } },
};
function bare(c, q, e, w, t) {                         // rubbed through: what is beneath, and a thin darker border
  if (e < -2 * q.u) return c;
  if (w.as !== "bright") c = mix(c, times(q.plain, 0.6), crisp(q, e + 0.7 * q.u ** 0.5, 0.6) * 0.45);
  return mix(c, times(w.colour ? rgb(w.colour) : q.m.bare, 0.95 + 0.1 * noise(q.x / q.u, q.y / q.u, t.seed + 9)), crisp(q, e, 0.6) * 0.95);
}
// Round specks in a loose grid. much: how many there are, 0 to 1. Returns mm inside the nearest one.
function specks(q, s, cell, much) {
  if (much <= 0) return -1e9;
  const i = Math.floor(q.x / cell), j = Math.floor(q.y / cell); let e = -1e9;
  for (let a = i - 1; a <= i + 1; a++) for (let b = j - 1; b <= j + 1; b++) {
    const h = hash(a, b, s); if (h > much) continue;
    e = Math.max(e, cell * (0.12 + 0.4 * hash(a, b, s + 1) ** 2) * Math.min(1, (much - h) * 4 + 0.35) - Math.hypot(q.x - (a + hash(a, b, s + 2)) * cell, (q.y - (b + hash(a, b, s + 3)) * cell) * 1.25) + (noise(q.x / cell * 4, q.y / cell * 4, s + 4) - 0.5) * cell * 0.2);
  }
  return e;
}

// Causes happen in this order, whatever order the story lists them in. A hand-written mark ("own") comes last, unless it names a cause to follow.
const ORDER = ["aged", "outdoors", "stood", "ran", "crevice", "heat", "dried", "rubbed", "split", "knocked", "dragged", "own"];

// ---------- nothing fails silently ----------
// What each cause can be told. A ! means it can't do without; a | b! means one of them. from, on and at mean the same.
const COMMON = "cause patch begins down ground stretch colour", TOLD = { aged: "from share", outdoors: "from reach|dirt! shade", stood: "from deep! spots stuff as", ran: "from! length! wide runs ring thick stuff", crevice: "from! reach! as", heat: "from! reach!",
  dried: "from! size|reach! stuff drips specks as way", split: "from! to|length! wide both fork lost where", rubbed: "from! wide as ragged", knocked: "from hits|count! size wide cut", dragged: "from! wide count long way", own: "paint! after" };
const AS = { stood: ["tide", "crust"], crevice: ["dirt", "rust"], dried: ["smear", "thick"], rubbed: ["bare", "grip", "bright"] };
const PATCH = "outline! material! colour grain down features areas paint coarse wraps height", FEATURE = "at|line|area! r", STORY = "age seed marks budget lived aged";
function check(what, given, allowed) {                 // throws at the first word it doesn't know, or the first it misses
  if (!given || typeof given !== "object") throw new Error(`${what} should be { ... }, but is ${JSON.stringify(given)}`);
  const words = allowed.split(" "), known = words.flatMap((w) => w.replace("!", "").split("|"));
  for (const k of Object.keys(given)) if (!known.includes(k)) throw new Error(`${what} doesn't know "${k}". It can be told: ${known.join(", ")}`);
  for (const w of words) if (w.endsWith("!") && !w.slice(0, -1).split("|").some((k) => given[k] !== undefined)) throw new Error(`${what} needs ${w.slice(0, -1).split("|").join(" or ")}`);
}
const number = (v) => typeof v === "number" && isFinite(v), points = (v, least) => Array.isArray(v) && v.length >= least && v.every((p) => isPoint(p) && number(p[0]) && number(p[1]));
function checkFeature(what, f, more = "") {
  check(what, f, FEATURE + more); if (f.at ? !points([f.at], 1) : !points(f.line || f.area, f.line ? 2 : 3)) throw new Error(`${what}: ${f.at ? "at is one point, [x, y]" : f.line ? "line is a list of two or more points, [[x, y], [x, y]]" : "area is a list of three or more points"}, in mm`);
  if (f.r !== undefined && !number(f.r)) throw new Error(`${what}: r is a number of mm`);
}
function checkMark(given) {                            // hands the mark back with `on` and `at` written as `from`
  const { on, at, ...w } = given, name = `a "${w.cause}" mark`, told = TOLD[w.cause];
  if (!told) throw new Error(`the kit has no cause "${w.cause}". It has: ${Object.keys(TOLD).join(", ")}`);
  const starts = [w.from, on, at].filter((f) => f !== undefined); if (starts.length > 1) throw new Error(`${name} is told where it starts twice: from, on and at mean the same`);
  if (starts.length) w.from = starts[0]; check(name, w, `${COMMON} ${told}`);
  for (const k of ["from", "shade"]) if (Array.isArray(w[k]) && !points([w[k]], 1) && !points(w[k], 2)) throw new Error(`${name} has a list for ${k}: ${JSON.stringify(w[k])}. It takes one feature: write a mark for each`);
  if (w.to !== undefined && typeof w.to !== "string" && !points([w.to], 1)) throw new Error(`${name}: to is one point, [x, y], or the name of a feature, but is ${JSON.stringify(w.to)}`);
  if (w.as !== undefined && !AS[w.cause].includes(w.as)) throw new Error(`${name} can't be as: "${w.as}". It has: ${AS[w.cause].join(", ")}`);
  for (const k of "begins ground reach dirt deep length wide size count long runs ring thick share cut".split(" ")) if (w[k] !== undefined && !number(w[k])) throw new Error(`${name}: ${k} should be a number, but is ${JSON.stringify(w[k])}`);
  if (w.stuff) stuffed(w.stuff); if (w.colour) list(w.colour).forEach((c) => rgb(`${c}`)); if (w.hits && !points(w.hits, 1)) throw new Error(`${name}: hits is a list, [[x, y, size], ...]`);
  if (w.count && !w.from) throw new Error(`${name} with a count needs on: the feature it is scattered over`);
  return w;
}

// ---------- shine ----------
// How rough and how metallic a mark leaves the surface: rust and dirt are dull, a chip or a rub shows what is under the paint.
const shine = (w, m) => { const steel = m.metal > 0.3 || m.rusts;
  return w.cause === "aged" || w.cause === "outdoors" ? [Math.min(1, m.rough + 0.15), m.metal * 0.8] : w.cause === "heat" ? [m.rough + 0.1, m.metal * 0.8] : w.as === "bright" ? [m.rough * 0.7, m.metal]
    : (w.cause === "rubbed" && w.as !== "grip") || w.cause === "dragged" || (w.cause === "knocked" && m.metal > 0.3) ? (steel ? [0.38, 0.6] : [m.rough, 0]) : [0.9, 0]; };

// ---------- the kit's one door ----------
// surfaces: { name: { outline, material, colour, grain, down, features, areas, paint } }. story: { age, seed, marks, budget, lived, aged }. px: mm to one dot of the texture.
// lived: "indoors" or "outdoors" (what most trash does, so it is taken when nothing is said). With the size of the object it settles how much of
// every patch goes tired by full age. aged: that share said outright, 0 to 1. An "aged" mark with its own share says it for one patch.
const LIVED = { indoors: [0.04, 0.1], outdoors: [0.05, 0.3] };   // [the share for something 60 mm across or less, how much more for something of 1.2 m]
// Hands back { at(name, x, y) -> [r, g, b, mm of material left before a cut, or null, rough, metal, the unworn colour], asked: the share covered before the budget, shrink: how much the budget held the marks back, 1 for not at all, aged }.
export function weather(surfaces, story, px) {
  check("the story", story, STORY); if (!number(px) || px <= 0) throw new Error(`the third thing weather() is told is how many mm one dot of the texture covers, but it is ${px}`);
  const { age = 1, seed = 1, budget = 0.4, lived = "outdoors" } = story, names = Object.keys(surfaces), S = {}, marks = (story.marks || []).map(checkMark);
  if (!LIVED[lived]) throw new Error(`lived is "${lived}", but it can only be: ${Object.keys(LIVED).join(", ")}`);
  if (story.aged !== undefined && !(story.aged >= 0 && story.aged <= 1)) throw new Error(`aged is the share of the surface that goes dull, 0 to 1, but it is ${story.aged}`);
  for (const name of names) {
    check(`the patch "${name}"`, surfaces[name], PATCH); if (!points(surfaces[name].outline, 3)) throw new Error(`the patch "${name}": outline is a list of three or more corners, [[x, y], ...], in mm`);
    for (const [k, f] of Object.entries(surfaces[name].features || {})) checkFeature(`the feature "${k}" of the patch "${name}"`, f);
    for (const a of surfaces[name].areas || []) checkFeature(`an area of the patch "${name}"`, a, " material! colour border");
    if (!marks.some((w) => w.cause === "aged" && (!w.patch || list(w.patch).includes(name)))) marks.push({ cause: "aged", patch: name });
    const s = surfaces[name], xs = s.outline.map((p) => p[0]), ys = s.outline.map((p) => p[1]), wide = Math.max(...xs) - Math.min(...xs), high = Math.max(...ys) - Math.min(...ys);
    const m = material(s.material, s.colour), grain = unit(s.grain || (wide >= high ? [1, 0] : [0, 1]));
    S[name] = { ...s, name, m, grain, big: clamp(Math.max(wide, high) / 150, 1, 4), u: s.coarse || clamp((Math.min(wide, high) / 40) ** (Math.min(wide, high) > 40 ? 0.2 : 0.5), 0.6, 2), box: [Math.min(...xs), Math.min(...ys), wide, high],
      features: { ...s.features, outline: { line: closed(s.outline) }, all: { area: s.outline } }, areas: (s.areas || []).map((a) => ({ ...a, m: material(a.material, a.colour), f: a })) };
  }
  const across = Math.sqrt(Math.max(...names.map((n) => S[n].box[2] * S[n].box[3]))), [least, more] = LIVED[lived];
  const aged = story.aged ?? least + more * clamp(Math.log(across / 60) / Math.log(20));
  const plainOf = (s, x, y) => {                       // the clean object: its material's grain, the areas made of something else, then the model's own marks
    const grain = (m) => m.grain((l, w, k) => noise((x * s.grain[0] + y * s.grain[1]) / l, (y * s.grain[0] - x * s.grain[1]) / w, k), s.big); let m = s.m, c = null;
    for (const a of s.areas) { const d = far(a.f, x, y)[0]; if (d < 0.3) { m = a.m; } if (d < 3) { c = c || grain(s.m); c = mix(c, times(c, 0.45), clamp(1 - Math.abs(d) / 1.3) * (a.border ?? 0.7)); c = mix(c, grain(a.m), clamp(0.5 - d / Math.max(px, 0.5))); } }
    c = c || grain(m); return [s.paint ? s.paint(c, x, y) : c, m];
  };
  const ready = (years, shrink, counting) => {
    const steps = Object.fromEntries(names.map((n) => [n, []]));
    marks.forEach((w, i) => {
      const cause = CAUSES[w.cause], on = w.patch ? list(w.patch) : names;
      for (const name of on) {
        const s = S[name], tired = w.cause === "aged" || (w.cause === "outdoors" && s?.m.silvers); if (tired && counting) continue;   // the material's own ageing is not part of the budget
        if (!s) throw new Error(`a "${w.cause}" mark names the patch "${name}", but there is only: ${names.join(", ")}`);
        const sd = seed * 97 + i * 131 + names.indexOf(name) * 17, r = (a, b) => hash(a * 7 + 3, b * 13 + 5, sd), begins = w.begins ?? cause?.begins ?? 0, a = clamp((years - begins) / (1 - begins)); if (a <= 0) continue;
        const where = (f) => {                   // a feature by name, or written out; from and to keep a stretch of a line
          if (f === undefined) return null; const g = typeof f === "string" ? s.features[f] : isPoint(f) ? { at: f, r: 0 } : Array.isArray(f) ? { line: f } : f;
          if (!g) throw new Error(`a "${w.cause}" mark starts from "${f}", but the patch "${name}" has only: ${Object.keys(s.features).join(", ")}`);
          if (typeof f !== "string") checkFeature(`what a "${w.cause}" mark on "${name}" starts from`, g); if (w.stretch && g.at) throw new Error(`a "${w.cause}" mark on "${name}" can't stretch along "${f}": it is a point`);
          return w.stretch ? { r: g.r, line: part(g.line || closed(g.area), ...w.stretch) } : g;
        };
        const down = unit(w.down || s.down || [0, 1]), levels = s.outline.map((p) => p[0] * down[0] + p[1] * down[1]), low = Math.max(...levels);
        const t = { base: s.m, box: s.box, wraps: s.wraps, px, aged, lived, seed: sd, r, u: s.u, grain: s.grain, down, low: w.ground ?? low, high: s.height ? low - Math.max(...s.outline.map((p) => s.height(...p))) : Math.min(...levels), up: s.height && !w.down ? s.height : (x, y) => (w.ground ?? low) - (x * down[0] + y * down[1]), g: Math.pow(a, 0.85) * (tired ? 1 : shrink), where,
          need: (v) => where(v.from),
          born: (k, spread) => clamp((a - r(k, 77) * spread) / (1 - spread)) * shrink, within: (x, y) => within(x, y, s.outline),
          inside: (ring, k) => { const bx = ring.map((p) => p[0]), by = ring.map((p) => p[1]), x0 = Math.min(...bx), y0 = Math.min(...by); for (let n = 0; n < 40; n++) { const p = [x0 + r(k, 100 + n) * (Math.max(...bx) - x0), y0 + r(k, 200 + n) * (Math.max(...by) - y0)]; if (within(p[0], p[1], ring)) return p; } return ring[0]; } };
        const paint = cause ? cause.set(w, t) : (c, q) => w.paint(c, q, { g: t.g, age: a, far: (f) => far(where(f), q.x, q.y), noise: (x, y, k) => noise(x, y, sd + k), fbm: (x, y, k) => fbm(x, y, sd + k), crisp: (e, soft) => crisp(q, e, soft), mix, smooth, rgb, times });
        steps[name].push({ order: ORDER.indexOf(w.after || w.cause) + (w.after ? 0.5 : 0) + i / 1000, paint, w });
      }
    });
    for (const n of names) steps[n].sort((a, b) => a.order - b.order);
    return (name, x, y) => {
      const s = S[name]; if (!s) throw new Error(`kit.at was asked for the patch "${name}", but there is only: ${names.join(", ")}`);
      const [plain, m] = plainOf(s, x, y), q = { x, y, u: s.u, px, m, plain }; let c = plain, left = null, { rough, metal } = m;
      for (const { paint, w } of steps[name]) {
        const b = c; c = paint(c, q); if (paint.left) left = Math.min(left ?? 9, paint.left(q));
        if (c !== b) { const k = clamp((Math.abs(c[0] - b[0]) + Math.abs(c[1] - b[1]) + Math.abs(c[2] - b[2])) / 70), [r1, m1] = shine(w, m); rough += (r1 - rough) * k; metal += (m1 - metal) * k; }
      }
      return [c[0], c[1], c[2], left, rough, metal, plain];
    };
  };
  // The budget is counted at full age, so that every age belongs to the same object: too much, and every mark is grown a little less.
  const share = (at) => { let on = 0, all = 0; for (const n of names) { const [x0, y0, w, h] = S[n].box, step = Math.sqrt((w * h) / 1500); for (let x = x0 + step / 2; x < x0 + w; x += step) for (let y = y0 + step / 2; y < y0 + h; y += step) { if (!within(x, y, S[n].outline)) continue; const c = at(n, x, y), k = step * step; all += k; if (apart(c.slice(0, 3), c[6]) >= 0.05) on += k; } } return on / all; };
  let shrink = 1, covered = marks.length && age > 0 ? share(ready(1, 1, true)) : 0; const asked = covered;
  if (covered > budget) { let lo = 0.3, hi = 1; for (let i = 0; i < 6; i++) { const mid = (lo + hi) / 2; if ((covered = share(ready(1, mid, true))) > budget) hi = mid; else lo = mid; } shrink = lo; }
  const at = ready(age, shrink);
  return { at, asked, shrink, aged };
}
