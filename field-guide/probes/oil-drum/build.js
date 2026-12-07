// Probe: oil drum, first round and the quick check on draft 0.3. Builds every variant, every state and all six damages from
// spec.json, and measures them back. Built only from the spec, the shared lists, the builder notes, the map (parts 5 and 6), the
// spun profile recipe page and the template. Each "guess N" is explained in the report. A variant's differences are read from
// resolve() and the spec's facts: its sizes, parts, states, recipe top and `without`. Never from its name.
import { THREE, mm, resolve, finish, points, canvasTexture, nameParts, point, detailAt, smoother, marker } from "../tools/probe.js";

export const damages = ["dented", "crushed from the side", "flattened", "burned", "rusted through", "shot"];
export const showcase = ["55 gallon", "open head", "30 gallon"];

// The spec's exception (draft 0.3): 20 sides. The medium class gives 12 to 16 (shared lists).
export const AS_BUILT_SIDES = 20;
// The builder notes: a small closure set into a face, like a drum's bung, is a small round part at 12 sides
const BUNG_SIDES = 12;

// Triangle steps, in the builder notes' order. Rule 1: the bungs and the lever are must-haves, the stencil is already printed, so
// nothing moves into the texture. Rule 2: all twelve rings are named in the Shape prose, so none drops. Rule 3: the bungs are
// small round parts (builder notes), so they drop to 6 sides. Rule 4: the opened inside is already one band and a floor.
// Rule 5: nothing is built as a rounded edge. Rule 6: the drum drops to the medium class's top, then its lowest.
// Going up: the drum is already over the class's top count (16), and the bungs at 12, so only the hoops' curves are left.
export const ladder = {
  down: [
    { rule: 3, what: "the bungs drop from 12 sides to 6, the fewest for a small round part", set: { bungSides: 6 } },
    // guess 21: 4 sides a step, as the car tire's ladder does, so the slider stops at the class's top
    { rule: 6, what: "the drum drops from 20 sides to 16, the medium class's top", set: { sides: 16 } },
    { rule: 6, what: "the drum drops from 16 sides to 12, the medium class's lowest", set: { sides: 12 } },
  ],
  up: [
    // step guess: a hoop is "a rounded ridge" whose middle is its peak ring, so going up it gets a ring each side of its peak
    { rule: 2, what: "each hoop gets a ring each side of its peak", set: { smoothHoops: true } },
  ],
};

// ---------- Texture layout (UV, v = 0 at the bottom) ----------
// The recipe's step 6: the straight body (with its hoops) is a strip in the top half, its middle facing the front; the rest shares
// the bottom half. guess 13: the spots' sizes, gaps of 6 px or more at 1024, and the spot for broken edges.
const STRIP = 0.011, GAP = 0.006;
const strips = ["bottom underside", "bottom recess", "bottom outer", "bottom step", "top step", "top outer", "top flat", "top drop",
  "ring step", "ring outer", "ring top", "ring drop", "curl step", "curl outer", "curl top"];
const UV = {
  body: [0, 0.52, 1, 0.98],
  inside: [0, 0.48, 1, 0.51],
  topHead: [0.11, 0.11, 0.1], bottomHead: [0.33, 0.11, 0.1], lid: [0.55, 0.11, 0.1], floor: [0.77, 0.11, 0.1],
  largeTop: [0.915, 0.035, 0.022], largeSide: [0.945, 0.015, 0.99, 0.055],
  smallTop: [0.915, 0.085, 0.018], smallSide: [0.945, 0.07, 0.99, 0.1],
  lever: [0.89, 0.11, 0.99, 0.13],
  broken: [0.89, 0.145, 0.99, 0.215],
};
strips.forEach((k, i) => (UV[k] = [0, 0.225 + i * (STRIP + GAP), 1, 0.225 + i * (STRIP + GAP) + STRIP]));
export const brokenSpot = UV.broken;

// ---------- Reading the phrases ----------
const num = (text, re, fallback = null) => { const m = String(text ?? "").match(re); return m ? +m[1] : fallback; };
const phrase = (list, name) => (list || []).find((p) => String(p).split(",")[0].trim() === name);
function bungOf(facts, name) {   // "about 64 mm across standing about 6 mm off the top head, its middle 0.37 of the diameter right"
  const p = phrase(facts.shape["loose parts"], name);
  if (!p) return null;
  const side = /of the diameter left/.test(p) ? -1 : 1;
  return { name, d: num(p, /(\d+(?:\.\d+)?) mm across/), h: num(p, /(\d+(?:\.\d+)?) mm off/), share: side * num(p, /middle ([\d.]+) of the diameter/) };
}
function bandOf(text) {   // "from 0.42 to 0.58 of the height, 100 degrees round", and "its middle 70 degrees right of the front"
  if (!text) return null;
  const m = String(text).match(/from ([\d.]+) to ([\d.]+) of the height/), deg = num(text, /(\d+) degrees round/);
  const mid = num(text, /middle (\d+) degrees (?:right|left)/, 0) * (/degrees left/.test(text) ? -1 : 1);
  return { lo: +m[1], hi: +m[2], deg, mid };
}

// ---------- Sizes ----------

const SHEET = 1;   // the spec and the recipe: "one sheet in" is built 1 mm thick
// The spec: the lever is a flat bar bent to the ring's face, about 25 mm tall, standing 10 mm off it; its length is a size.
// guess 7 (draft 0.3): "standing 10 mm off" is its outer face's distance from the ring's face; it is solid back to the ring, whose
// face hides its back.
const LEVER = { tall: 25, off: 10 };

function plan(spec, { variant, sizes = {}, given = {} }) {
  const facts = spec.facts, r = resolve(facts, variant, sizes, given), s = r.sizes, own = facts.variants?.[variant] || {};
  const top = own.recipe?.top ?? facts.shape.recipe.top;   // the recipe line: the variant's own top, or the object's
  const D = s.diameter, H = s.height, hso = s["hoop stand-out"], hb = s["hoop band"], hr = s["hoop rise"];
  const cso = s["chime stand-out"], ch = s["chime height"], rec = s["head recess"];
  const R = D / 2, Rb = R - hso, Rc = Rb + cso;   // the Shape prose: the body is the diameter less two hoop stand-outs
  const curlPhrase = phrase(own["fixed details"], "curl");
  const clamp = top === "lid under a clamp ring";
  const L = { top, clamp, D, H, hso, hb, hr, cso, ch, rec, R, Rb, Rc, lowY: hr, upY: H - hr };
  if (clamp) {
    L.rso = s["ring stand-out"]; L.rh = s["ring height"]; L.lbr = s["lid below ring"];
    L.curlTop = H - num(curlPhrase, /its top (\d+(?:\.\d+)?) mm under/, 6);
    L.curlH = ch;   // the spec: the curl is as tall as a chime
    L.lever = s["lever length"];
    L.curlBottom = L.curlTop - L.curlH;
  }
  const stencil = bandOf(phrase(r.fixed.includes("stencil") ? facts.shape["fixed details"] : [], "stencil"));
  const diamond = bandOf(phrase(facts.switches, "hazard diamond"));
  return { r, s, L, stencil, diamond, bungs: ["large bung", "small bung"].filter((b) => r.loose.includes(b)).map((b) => bungOf(facts, b)) };
}

// ---------- Geometry (all in mm until the end) ----------

// The side columns: the polygon's corners, plus extra columns inside windows of angle (damage cuts, builder notes). An extra
// column lies on the polygon's flat face (k scales its radius), so the shape doesn't change until damage moves it.
function anglesFor(n, windows = []) {
  const step = (2 * Math.PI) / n, list = Array.from({ length: n + 1 }, (_, j) => -Math.PI + j * step);
  for (const w of windows) for (let a = w.from; a <= w.to + 1e-9; a += w.step) if (a > -Math.PI && a < Math.PI) list.push(a);
  list.sort((a, b) => a - b);
  const out = list.filter((a, i) => i === 0 || a - list[i - 1] > 1e-6);
  return out.map((a) => { const f = Math.min(n - 1, Math.floor((a + Math.PI) / step + 1e-9)), mid = -Math.PI + (f + 0.5) * step; return { a, k: Math.cos(Math.PI / n) / Math.cos(a - mid) }; });
}

// A spun profile over a list of columns, the same angles and winding as probe.js's spin (u = 0.5 faces +Z). `uv.rect` with
// `vOf(r, y, i)` (0 to 1) or `fractions`; `uv.polar` [cu, cv, rad] lays it flat by radius. `keep(i, j)` leaves a cell out.
function spinA(profile, cols, uv, { keep = null, vOf = null } = {}) {
  const pos = [], uvs = [], idx = [], w = cols.length;
  const len = [0];
  for (let i = 1; i < profile.length; i++) len.push(len[i - 1] + Math.hypot(profile[i][0] - profile[i - 1][0], profile[i][1] - profile[i - 1][1]));
  const rMax = Math.max(...profile.map((p) => p[0])) || 1;
  profile.forEach(([r, y], i) => {
    for (const { a, k } of cols) {
      pos.push(r * k * Math.sin(a), y, r * k * Math.cos(a));
      if (uv.rect) { const [u0, v0, u1, v1] = uv.rect, t = vOf ? vOf(r, y, i) : len[i] / (len.at(-1) || 1); uvs.push(u0 + (u1 - u0) * (a / (2 * Math.PI) + 0.5), v0 + (v1 - v0) * t); }
      else { const [cu, cv, rad] = uv.polar; uvs.push(cu + Math.sin(a) * rad * (r * k) / rMax, cv + Math.cos(a) * rad * (r * k) / rMax); }
    }
  });
  for (let i = 0; i < profile.length - 1; i++) for (let j = 0; j < w - 1; j++) {
    if (keep && !keep(i, j)) continue;
    const a = i * w + j, b = a + 1, c = a + w, d = c + 1;
    if (profile[i][0] > 1e-9) idx.push(a, b, c);
    if (profile[i + 1][0] > 1e-9) idx.push(b, d, c);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  g.setIndex(idx);
  g.userData.profile = profile; g.userData.cols = cols;
  return g;
}

// Loose quads: each [[x, y, z] x 4] with [[u, v] x 4].
function quads(list) {
  const pos = [], uvs = [], idx = [];
  for (const [p, t] of list) { const b = pos.length / 3; p.forEach((q) => pos.push(...q)); t.forEach((q) => uvs.push(...q)); idx.push(b, b + 1, b + 2, b, b + 2, b + 3); }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  g.setIndex(idx);
  return g;
}
const inRect = ([u0, v0, u1, v1], a, b) => [u0 + (u1 - u0) * a, v0 + (v1 - v0) * b];

// A straight wall at radius r from y0 to y1, with extra rings at the heights given that fall inside it.
const wall = (r, y0, y1, extra = []) => [[r, y0], ...[...new Set(extra)].filter((y) => y > y0 + 0.5 && y < y1 - 0.5).sort((a, b) => a - b).map((y) => [r, y]), [r, y1]];
const evenly = (y0, y1, n) => Array.from({ length: n - 1 }, (_, i) => y0 + ((y1 - y0) * (i + 1)) / n);

// ---------- Damage plans (guesses 15 to 20) ----------
// Each gives extra columns (windows), extra rings, cells to leave out (holes) and how points move. Angles: 0 is the front, +X
// is positive. Everything comes after the whole model is built (builder notes, Damage).
function damagePlan(damage, L, n, yTop, dentScale = 1, dentOnPrint = false) {
  const { H, ch, Rb, hb, lowY, upY } = L, face = (2 * Math.PI) / n;
  const sec1 = [ch, lowY - hb / 2], sec2 = [lowY + hb / 2, upY - hb / 2];
  const out = { windows: [], rings: [], holes: [], chimeHoles: [], inner: false, deform: null, bodyOnly: true };
  if (damage === "dented") {
    // The shared lists (draft 0.3): each dent a fifth of the diameter across, pressed in a tenth of that, and on a big plain face,
    // like a drum's side, about three times deeper and darkened inside. The spec: in the body's plain faces, between the hoops and
    // between a hoop and a chime. guess 15: two dents, across a fifth of the body's diameter (the round body's), so 34 mm deep;
    // one between the hoops 55 degrees right of the front, just past the stencil (a dent on the print hides under it), one between
    // the lower hoop and the bottom chime on the left, so both show from the hero angle. A cone with a soft sharp middle, since a
    // smooth bend reads as design.
    const rad = (0.2 * 2 * Rb) / 2, depth = 0.2 * 2 * Rb * 0.1 * 3 * dentScale;
    const dents = [{ a: dentOnPrint ? 0.3 : 0.96, y: (sec2[0] + sec2[1]) / 2 }, { a: -0.45, y: (sec1[0] + sec1[1]) / 2 + 10 }];
    for (const d of dents) { const span = (rad * 1.2) / Rb; out.windows.push({ from: d.a - span, to: d.a + span, step: face / 6 }); out.rings.push(...evenly(d.y - rad * 1.2, d.y + rad * 1.2, 10)); }
    out.dents = dents.map((d) => ({ ...d, rad, depth }));
    out.deform = (p, name) => {
      if (!["body"].includes(name)) return p;
      const [x, y, z] = p, a = Math.atan2(x, z), r = Math.hypot(x, z);
      let push = 0;
      for (const d of out.dents) { const dd = Math.hypot(Rb * (a - d.a), y - d.y); if (dd < d.rad) push = Math.max(push, d.depth * Math.pow(1 - dd / d.rad, 1.2)); }
      const k = (r - push) / r;
      return [x * k, y, z * k];
    };
  }
  if (damage === "crushed from the side") {
    // The spec (draft 0.3): not squeezed evenly. One side caves in at the middle height, between the hoops, and the hoops kink
    // inward where they cross the cave; the far side and the chimes stay round. The shared row's 40 to 60% across is measured at
    // the cave's deepest point only (the probe takes 50% of the diameter), bulging 15 to 20% the other way (17.5%).
    // guess 16 (draft 0.3): the cave faces 60 degrees right of the front, so the hero angle sees into it and its edge shows on the
    // outline. It is pushed straight in, across the drum, weighted by cos² round the drum (nothing past a quarter turn either side)
    // and by a V up the drum: a sharp crease at the middle height, fading to nothing at the chimes. The bulge is the drum's
    // width the other way, at the crease, on the near half only, fading to nothing by 150 degrees from the cave.
    const a0 = (60 * Math.PI) / 180, ux = Math.sin(a0), uz = Math.cos(a0), mid = H / 2, half = Math.min(mid - ch, yTop - mid);
    const push = 2 * Rb - 0.5 * L.D;   // the near wall goes in until the drum is half the diameter across, at the deepest point
    const wy = (y) => Math.max(0, 1 - Math.abs(y - mid) / half);
    out.cave = { a0, mid, push };
    const wStep = face / 3, wSpan = Math.round((Math.PI * 0.55) / wStep) * wStep;   // a column on the cave's middle line
    out.windows.push({ from: a0 - wSpan, to: a0 + wSpan, step: wStep });
    out.rings.push(...evenly(mid - half, mid + half, 12), mid);
    out.splitAt = mid;   // the crease is a hard edge: the body between the hoops is two pieces, meeting at it
    out.deform = (p, name) => {
      if (!["body", "lower hoop", "upper hoop"].includes(name)) return p;
      const [x, y, z] = p, u = x * ux + z * uz, v = x * uz - z * ux, r = Math.hypot(x, z) || 1, c = u / r;
      let da = Math.atan2(x, z) - a0; da = Math.abs(Math.atan2(Math.sin(da), Math.cos(da)));
      const w = wy(y), nu = u - push * w * (c > 0 ? c * c : 0);
      const side = da <= Math.PI / 2 ? 1 : da >= (5 * Math.PI) / 6 ? 0 : 0.5 + 0.5 * Math.cos(((da - Math.PI / 2) / (Math.PI / 3)) * Math.PI);
      const nv = v * (1 + 0.175 * w * side);
      return [nu * ux + nv * uz, y, nu * uz - nv * ux];
    };
    out.bodyOnly = false;
  }
  if (damage === "flattened") {
    // The shared lists: down to about a fifth of the height. The spec: the heads stay round and flat and the wall folds out
    // between them to about 1.15 times the diameter. guess 17: the wall folds in creases every eighth of its height, more on
    // some sides than others; the top parts drop as one piece.
    const Hf = 0.2 * H, drop = H - Hf, A = 1.15 * L.R - Rb;
    out.rings.push(...evenly(ch, yTop, 16));
    out.Hf = Hf;
    const mapY = (y) => (y <= ch ? y : y >= yTop ? y - drop : ch + ((y - ch) * (yTop - drop - ch)) / (yTop - ch));
    out.deform = (p, name) => {
      const [x, y, z] = p;
      if (["body", "lower hoop", "upper hoop"].includes(name)) {
        const tt = Math.min(Math.max((y - ch) / (yTop - ch), 0), 1), a = Math.atan2(x, z), r = Math.hypot(x, z);
        const f = Math.pow(Math.sin(Math.PI * tt), 0.7) * (0.8 + 0.2 * Math.cos(8 * Math.PI * tt)), g = 0.82 + 0.18 * Math.cos(3 * a + 0.6);
        const k = (r + A * f * g) / r;
        return [x * k, mapY(y), z * k];
      }
      if (name === "inside wall") return [x, mapY(y), z];
      return [x, y > H / 2 ? y - drop : y, z];
    };
    out.bodyOnly = false;
  }
  if (damage === "rusted through") {
    // The spec: low on the body and along the bottom chime, where water stands. guess 18: four ragged holes in the body's lowest
    // piece, 20 to 40 mm across their middles, and three runs along the bottom chime; a sheet-thin inside shows through, dark.
    const holes = [{ a: 0.25, y: ch + 45, rad: 38 }, { a: -0.55, y: ch + 30, rad: 28 }, { a: 1.35, y: ch + 60, rad: 34 }, { a: -2.2, y: ch + 40, rad: 30 }];
    out.holes = holes;
    out.chimeHoles = [{ from: 0.05, to: 0.5 }, { from: -0.85, to: -0.5 }, { from: 1.2, to: 1.6 }];
    for (const h of holes) { const span = (h.rad * 1.5) / Rb; out.windows.push({ from: h.a - span, to: h.a + span, step: face / 6 }); }
    for (const c of out.chimeHoles) out.windows.push({ from: c.from, to: c.to, step: face / 6 });
    out.rings.push(...evenly(ch, ch + 110, 7));
    out.inner = true;
  }
  if (damage === "shot") {
    // The shared lists: a few round holes, dented in on the way in, torn out on the far side. guess 19: three bullets straight
    // through toward the back, between the hoops; entry holes one cell (about 14 mm) across, pressed in 5 mm round them; exit
    // holes about 45 mm across, their edges pushed out 8 mm in petals.
    const mid = (sec2[0] + sec2[1]) / 2;
    const entry = [{ a: 0.18, y: mid + 20 }, { a: 0.3, y: mid - 15 }, { a: 0.1, y: mid - 45 }];
    out.entry = entry.map((e) => ({ ...e, rad: 6 }));
    out.exit = entry.map((e) => ({ a: Math.PI - e.a, y: e.y - 12, rad: 22 }));
    for (const g of [out.entry, out.exit]) { const lo = Math.min(...g.map((e) => e.a)) - 0.2, hi = Math.max(...g.map((e) => e.a)) + 0.2; out.windows.push({ from: lo, to: hi, step: face / 8 }); }
    out.rings.push(...evenly(mid - 100, mid + 70, 12));
    out.holes = [...out.entry, ...out.exit];
    out.deform = (p, name) => {
      if (name !== "body") return p;
      const [x, y, z] = p, a = Math.atan2(x, z), r = Math.hypot(x, z);
      let push = 0;
      for (const e of out.entry) { const d = Math.hypot(Rb * (a - e.a), y - e.y); if (d < 30) push += 5 * (1 - d / 30); }
      for (const e of out.exit) {
        let da = a - e.a; da = Math.atan2(Math.sin(da), Math.cos(da));
        const d = Math.hypot(Rb * da, y - e.y); if (d < 40) push -= 8 * (1 - d / 40) * (0.6 + 0.4 * Math.sin(5 * Math.atan2(y - e.y, Rb * da)));
      }
      const k = (r - push) / r;
      return [x * k, y, z * k];
    };
    out.inner = true;
  }
  return out;
}
// A cell is a hole when its middle is inside a ragged circle round a hole's middle.
function inHole(holes, a, y, Rb) {
  return holes.some((h) => {
    let da = a - h.a; da = Math.atan2(Math.sin(da), Math.cos(da));
    const dx = Rb * da, dy = y - h.y, t = Math.atan2(dy, dx);
    return Math.hypot(dx, dy) < h.rad * (1 + 0.28 * Math.sin(5 * t + h.a * 7) + 0.14 * Math.sin(11 * t));
  });
}

function buildModel(spec, { variant, state, damage = null, sizes = {}, picks = {}, switches = {}, step = 0, skip = [], tints = {}, sides: forceSides = null, bungSides: forceBung = null, dentScale = 1, dentDark = true, dentOnPrint = false }) {
  const p = plan(spec, { variant, sizes, given: { picks, switches } });
  const { r, L } = p, { H, ch, rec, R, Rb, Rc, hb, lowY, upY } = L;
  state = state ?? r.states[0];
  const detail = damage ? {} : detailAt(ladder, step, skip);   // damaged models stay as built
  const cls = spec.classes[variant]?.class ?? "medium";
  const [loSides] = spec.shared.classTable[cls].sides;
  // forceSides, forceBung, dentScale and dentDark: the probe's own comparisons; not spec settings
  const n = forceSides ?? Math.max(detail.sides ?? spec.facts.exceptions?.sides ?? AS_BUILT_SIDES, loSides);
  const nb = forceBung ?? detail.bungSides ?? BUNG_SIDES;   // the bungs' own side count (rule 3)
  // The lid and ring are off when opened; the spec's Goes together: a flattened open head has lost its lid and ring.
  const hasLid = L.clamp && r.loose.includes("lid") && state !== "opened" && damage !== "flattened";
  const hasRing = L.clamp && r.loose.includes("clamp ring") && state !== "opened" && damage !== "flattened";
  const showCurl = L.clamp && r.fixed.includes("curl") && !hasRing;   // under the ring, the curl is wrapped all round: left out
  const closedTop = r.fixed.includes("top chime") && r.fixed.includes("top head");
  // The body's top: the top chime's bottom, the clamp ring's bottom (its rings take the chime's place), or the curl's bottom.
  // The spec and the recipe's Defaults: sealed, the body wall stops at the ring's bottom; the wall under it is left out.
  const yTop = closedTop ? H - ch : hasRing ? H - L.rh : L.curlBottom;
  // A missing bung: the template lets every loose part be missing; the probe takes `switches: {"large bung": false}` (guess 12).
  const bungs = p.bungs.map((b) => ({ ...b, missing: switches[b.name] === false }));
  const largeBung = bungs.find((b) => b.name === "large bung");
  // The spec: spill streaks need the large bung, so they don't come on a drum with it missing, and not on the open head.
  const spill = r.switches.includes("spill streaks") && switches["spill streaks"] === true && largeBung && !largeBung.missing;
  const diamondOn = r.switches.includes("hazard diamond") && switches["hazard diamond"] === true;
  const dmg = damage ? damagePlan(damage, L, n, yTop, dentScale, dentOnPrint) : { windows: [], rings: [], holes: [], chimeHoles: [], inner: false, deform: null };
  const fine = anglesFor(n, dmg.windows), base = anglesFor(n), kDisc = n === AS_BUILT_SIDES ? 1 : Math.cos(Math.PI / AS_BUILT_SIDES);
  const bungCols = anglesFor(nb), kBung = nb === BUNG_SIDES ? 1 : Math.cos(Math.PI / BUNG_SIDES);

  // v on the body strip by height, from the bottom chime's top to the top chime's bottom (one mapping for every variant and state)
  const vBody = (y) => (y - ch) / (H - 2 * ch);
  const geos = [];
  const add = (mesh, g, smooth) => { g.userData.mesh = mesh; g.userData.smooth = smooth; geos.push(g); return g; };
  const piece = (mesh, profile, uvKey, opts = {}) => {
    // step guess: at another side count a disc's UVs shrink inside the as-built one, so no step uses a texel the model as built doesn't
    const uv = UV[uvKey].length === 3 ? { polar: [UV[uvKey][0], UV[uvKey][1], UV[uvKey][2] * kDisc] } : { rect: UV[uvKey] };
    return add(mesh, spinA(profile, opts.cols ?? base, uv, opts), opts.smooth ?? `${mesh}-${geos.length}`);
  };
  const bodyOpts = (profile, holes = []) => ({
    cols: fine, vOf: (rr, y) => vBody(y),
    keep: holes.length ? (i, j) => !inHole(holes, (fine[j].a + fine[j + 1].a) / 2, (profile[i][1] + profile[i + 1][1]) / 2, Rb) : null,
  });

  // ---- The bottom: the bottom head, set up inside the bottom chime by the head recess, and the chime standing on the floor
  piece("bottom head", [[0, rec], [Rb, rec]], "bottomHead");
  piece("bottom chime", [[Rb, rec], [Rb, 0]], "bottom recess");              // guess 3: the recess wall belongs to the chime
  piece("bottom chime", [[Rb, 0], [Rc, 0]], "bottom underside");             // the spec: its underside a flat ring
  const chimeKeep = dmg.chimeHoles.length ? (i, j) => { const a = (fine[j].a + fine[j + 1].a) / 2; return !dmg.chimeHoles.some((c) => a > c.from + 0.02 && a < c.to - 0.02 && Math.sin(a * 40) > -0.6); } : null;
  piece("bottom chime", [[Rc, 0], [Rc, ch]], "bottom outer", { cols: dmg.chimeHoles.length ? fine : base, keep: chimeKeep });
  piece("bottom chime", [[Rc, ch], [Rb, ch]], "bottom step");

  // ---- The wall: body, lower hoop, body, upper hoop, body. guess 8: each hoop is its three rings, smoothed over its peak so it
  // reads as a rounded ridge, with a hard edge where it meets the body.
  const hoop = (y) => { const lo = [Rb, y - hb / 2], mid = [R, y], hi = [Rb, y + hb / 2]; return detail.smoothHoops ? smoother(lo, mid, hi) : [lo, mid, hi]; };
  const sec = [[ch, lowY - hb / 2], ...(dmg.splitAt ? [[lowY + hb / 2, dmg.splitAt], [dmg.splitAt, upY - hb / 2]] : [[lowY + hb / 2, upY - hb / 2]]), [upY + hb / 2, yTop]];
  const holesIn = (y0, y1) => dmg.holes.filter((h) => h.y > y0 - 60 && h.y < y1 + 60);
  sec.forEach(([y0, y1]) => { const prof = wall(Rb, y0, y1, dmg.rings); piece("body", prof, "body", bodyOpts(prof, holesIn(y0, y1))); });
  piece("lower hoop", hoop(lowY), "body", { cols: fine, vOf: (rr, y) => vBody(y), smooth: "lower hoop" });
  piece("upper hoop", hoop(upY), "body", { cols: fine, vOf: (rr, y) => vBody(y), smooth: "upper hoop" });

  // ---- The top
  let headY = null;
  if (closedTop) {
    piece("top chime", [[Rb, H - ch], [Rc, H - ch]], "top step");             // the top chime's bottom: a flat step out
    piece("top chime", [[Rc, H - ch], [Rc, H]], "top outer");
    piece("top chime", [[Rc, H], [Rb, H]], "top flat");                        // the spec: its top a flat ring, out to in
    headY = H - rec;
    piece("top chime", [[Rb, H], [Rb, headY]], "top drop");                    // the head drops straight down inside it
    // The spec: burned, a closed head's top head bulges up level with the chime's top. guess 20: a dome on two extra rings.
    if (damage === "burned") piece("top head", [[Rb, headY], [0.66 * Rb, H - 0.45 * rec], [0.33 * Rb, H - 0.12 * rec], [0, H]], "topHead");
    else piece("top head", [[Rb, headY], [0, headY]], "topHead");
  }
  if (hasRing) {   // the recipe's lid under a clamp ring, sealed: the ring takes the top chime's place
    const Rr = Rb + L.rso;
    piece("clamp ring", [[Rb, H - L.rh], [Rr, H - L.rh]], "ring step");
    piece("clamp ring", [[Rr, H - L.rh], [Rr, H]], "ring outer");
    piece("clamp ring", [[Rr, H], [Rb, H]], "ring top");                       // the spec: its top lip reaches in to the body wall
    piece("clamp ring", [[Rb, H], [Rb, H - L.lbr]], "ring drop");             // and drops to the lid
    // The spec: the lid is seen only at its middle's height inside the ring's lip; its two pressed rings are in the normal map
    if (hasLid) piece("lid", [[Rb, H - L.lbr], [0, H - L.lbr]], "lid");
    add("lever", lever(Rr, H - L.rh / 2, n, L.lever), "lever");
  }
  if (showCurl) {   // opened (or flattened): the curl is the drum's top, the inside wall one sheet in below it
    const ri = Rb - SHEET;
    piece("curl", [[Rb, L.curlBottom], [Rc, L.curlBottom]], "curl step");
    piece("curl", [[Rc, L.curlBottom], [Rc, L.curlTop]], "curl outer");
    piece("curl", [[Rc, L.curlTop], [ri, L.curlTop]], "curl top");
    piece("inside wall", [[ri, L.curlTop], [ri, rec]], "inside");              // the recipe: a straight body inside is one band
    piece("inside floor", [[ri, rec], [0, rec]], "floor");                     // with the bottom head as its floor
  }
  // Holes show a sheet-thin inside, dark, on the spot for broken edges (builder notes, Damage)
  if (dmg.inner) {
    const ri = Rb - SHEET, roof = closedTop ? H - rec : hasLid ? H - L.lbr : L.curlTop;
    piece("inner band", [[ri, roof], [ri, rec]], "broken");
    piece("inner floor", [[ri, rec], [0, rec]], "broken", { cols: base });
    if (closedTop || hasLid) piece(closedTop ? "inner ceiling head" : "inner ceiling lid", [[0, roof], [ri, roof]], "broken");
  }

  // ---- The bungs, small round parts at 12 sides (builder notes), on the top head, on a line left to right through its middle
  const bungAt = [];
  for (const b of bungs) {
    if (!closedTop) continue;
    const x = b.share * L.D, rb = b.d / 2, key = b.name === "large bung" ? ["largeSide", "largeTop"] : ["smallSide", "smallTop"];
    // On a burned, domed head the bung stands on the dome at its middle; its side reaches down to the dome at its outer edge.
    const domeY = (rr) => { if (damage !== "burned") return headY; const pts = [[Rb, headY], [0.66 * Rb, H - 0.45 * rec], [0.33 * Rb, H - 0.12 * rec], [0, H]]; for (let i = 0; i < 3; i++) { const [a, c] = [pts[i], pts[i + 1]]; if (rr <= a[0] && rr >= c[0]) return a[1] + ((c[1] - a[1]) * (a[0] - rr)) / (a[0] - c[0]); } return H; };
    const y0 = domeY(Math.abs(x) + rb), yt = domeY(Math.abs(x)) + b.h;
    bungAt.push({ ...b, x, y: yt });
    if (b.missing) continue;
    const side = spinA([[rb, y0], [rb, yt]], bungCols, { rect: UV[key[0]] }), cap = spinA([[rb, yt], [0, yt]], bungCols, { polar: [UV[key[1]][0], UV[key[1]][1], UV[key[1]][2] * kBung] });
    for (const g of [side, cap]) { g.translate(x, 0, 0); add(b.name, g, `${b.name}-${geos.length}`); }
  }

  // ---- Damage moves the points
  if (dmg.deform) for (const g of geos) {
    if (dmg.bodyOnly && g.userData.mesh !== "body") continue;
    const pos = g.attributes.position;
    for (let i = 0; i < pos.count; i++) { const q = dmg.deform([pos.getX(i), pos.getY(i), pos.getZ(i)], g.userData.mesh); pos.setXYZ(i, q[0], q[1], q[2]); }
  }

  for (const g of geos) g.scale(0.001, 0.001, 0.001);
  finish(geos);

  // ---- Texture and material
  const texSize = spec.shared.classTable[cls].texture;
  const tint = tintsOf(spec.facts, variant, r.picks, tints);
  const look = { L, n: texSize, tint, stencil: p.stencil, diamond: diamondOn ? p.diamond : null, spill, bungs: bungAt, damage, dmg: { holes: dmg.holes, chimeHoles: dmg.chimeHoles, entry: dmg.entry, dents: dentDark ? dmg.dents : null }, hasLid, kDisc };
  const { color, normal } = textures(look);
  // guess 14: one painted steel material for the whole drum. The lid's pressed rings are its only normal map.
  const mat = new THREE.MeshStandardMaterial({ map: color.texture, normalMap: normal, metalness: 0.35, roughness: 0.55, name: r.material });
  const group = new THREE.Group();
  group.name = "oil drum";
  for (const name of [...new Set(geos.map((g) => g.userData.mesh))]) {
    const list = geos.filter((g) => g.userData.mesh === name), mesh = new THREE.Mesh(mergeAll(list), mat);
    mesh.name = name;
    if (list.every((g) => g.userData.closure)) mesh.userData.closure = true;
    group.add(mesh);
  }

  // ---- Outline points (map part 6): the spec's twelve rings, each at its front point (+Z), named as the Shape prose names them.
  // On the open head the clamp ring's two rings, or the curl's, take the top chime's place (the Shape prose).
  if (!damage) {
    const pt = (id, mesh, rr, y) => point(id, mesh, "ring", [0, mm(y), mm(rr)]);
    const hl = hoop(lowY), hu = hoop(upY);
    const list = [
      pt("bottom chime bottom", "bottom chime", Rc, 0), pt("bottom chime top", "bottom chime", Rc, ch), pt("body bottom", "body", Rb, ch),
      pt("lower hoop bottom", "lower hoop", Rb, hl[0][1]), pt("lower hoop peak", "lower hoop", R, lowY), pt("lower hoop top", "lower hoop", Rb, hl.at(-1)[1]),
      pt("upper hoop bottom", "upper hoop", Rb, hu[0][1]), pt("upper hoop peak", "upper hoop", R, upY), pt("upper hoop top", "upper hoop", Rb, hu.at(-1)[1]),
      pt("body top", "body", Rb, yTop),
    ];
    if (closedTop) list.push(pt("top chime bottom", "top chime", Rc, H - ch), pt("top chime top", "top chime", Rc, H));
    else if (hasRing) list.push(pt("clamp ring bottom", "clamp ring", Rb + L.rso, H - L.rh), pt("clamp ring top", "clamp ring", Rb + L.rso, H));
    else if (showCurl) list.push(pt("curl bottom", "curl", Rc, L.curlBottom), pt("curl top", "curl", Rc, L.curlTop));
    group.userData.points = list;
  }
  // ---- Markers (builder notes): printed fixed details and printed switches, and a missing bung's printed hole
  const at = (deg, y, rr) => [mm(rr * Math.sin((deg * Math.PI) / 180)), mm(y), mm(rr * Math.cos((deg * Math.PI) / 180))];
  if (p.stencil && !damage) group.add(marker("stencil", at(0, H * (p.stencil.lo + p.stencil.hi) / 2, Rb), "body"));
  if (diamondOn && p.diamond && !damage) group.add(marker("hazard diamond", at(p.diamond.mid, H * (p.diamond.lo + p.diamond.hi) / 2, Rb), "body"));
  if (spill && !damage) group.add(marker("spill streaks", at(90, H - ch, Rc), "top chime"));
  for (const b of bungAt) if (b.missing) group.add(marker(b.name, [mm(b.x), mm(headY), 0], "top head"));

  // The sizes this model should have. Opened, the lid and ring are off, so their sizes go with them.
  const want = { ...p.s };
  if (L.clamp && !hasRing) { delete want["ring stand-out"]; delete want["ring height"]; delete want["lid below ring"]; }
  if (L.clamp && !hasRing) delete want["lever length"];
  return { group, canvas: color.canvas, texSize, named: [], sides: n, bungSides: nb, material: r.material, sizes: want, state, L, hasRing, showCurl, cave: dmg.cave ?? null, frontUV: inRect(UV.body, 0.5, vBody(H / 2)), frontMesh: "body" };
}

// The clamp ring's lever (the spec, draft 0.3): a flat bar bent to the ring's face, `length` along it, about 25 mm tall and
// standing 10 mm off it (guess 7), its middle on the front at the ring's middle height. It follows the ring's polygon from the
// front both ways, bending at each corner it passes. Its back against the ring is hidden and left out.
function lever(Rr, yMid, n, length) {
  const { tall, off } = LEVER, step = (2 * Math.PI) / n, half = length / 2, y0 = yMid - tall / 2, y1 = yMid + tall / 2;
  const corner = (j) => { const a = -Math.PI + j * step; return [Rr * Math.sin(a), Rr * Math.cos(a)]; };
  const f = Math.floor(Math.PI / step + 1e-9), A = corner(f), B = corner(f + 1);
  const t = A[0] / (A[0] - B[0]), F = [A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t];   // the front point, on the face at x = 0
  const walk = (dir) => {   // from the front, along the ring's faces, `half` mm; dir +1 toward +X
    const pts = [];
    let at = F, left = half, j = dir > 0 ? f + 1 : t < 1e-9 ? f - 1 : f;
    while (left > 1e-6) {
      const c = corner(j), d = Math.hypot(c[0] - at[0], c[1] - at[1]);
      if (d >= left) { pts.push([at[0] + ((c[0] - at[0]) * left) / d, at[1] + ((c[1] - at[1]) * left) / d]); break; }
      pts.push(c); left -= d; at = c; j += dir;
    }
    return pts;
  };
  const path = [...walk(-1).reverse(), F, ...walk(1)].filter((q, i, l) => i === 0 || Math.hypot(q[0] - l[i - 1][0], q[1] - l[i - 1][1]) > 1e-6);
  // Each segment's outward normal; the outer face's points meet at a miter over each bend
  const segN = path.slice(1).map((q, i) => { const m = [(q[0] + path[i][0]) / 2, (q[1] + path[i][1]) / 2], l = Math.hypot(...m); return [m[0] / l, m[1] / l]; });
  const outer = path.map((q, i) => {
    const na = segN[Math.max(i - 1, 0)], nb = segN[Math.min(i, segN.length - 1)], s2 = [na[0] + nb[0], na[1] + nb[1]], l = Math.hypot(...s2), m = [s2[0] / l, s2[1] / l];
    const k = off / (m[0] * na[0] + m[1] * na[1]);
    return [q[0] + m[0] * k, q[1] + m[1] * k];
  });
  const along = [0]; for (let i = 1; i < path.length; i++) along.push(along[i - 1] + Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]));
  const U = UV.lever, uu = (i) => along[i] / along.at(-1), list = [];
  for (let i = 0; i < path.length - 1; i++) {
    const s0 = path[i], s1 = path[i + 1], o0 = outer[i], o1 = outer[i + 1], a0 = uu(i), a1 = uu(i + 1);
    list.push([[[o0[0], y0, o0[1]], [o1[0], y0, o1[1]], [o1[0], y1, o1[1]], [o0[0], y1, o0[1]]], [inRect(U, a0, 0.1), inRect(U, a1, 0.1), inRect(U, a1, 0.9), inRect(U, a0, 0.9)]]);   // face
    list.push([[[s0[0], y1, s0[1]], [o0[0], y1, o0[1]], [o1[0], y1, o1[1]], [s1[0], y1, s1[1]]], [inRect(U, a0, 0.9), inRect(U, a0, 1), inRect(U, a1, 1), inRect(U, a1, 0.9)]]);   // top
    list.push([[[s1[0], y0, s1[1]], [o1[0], y0, o1[1]], [o0[0], y0, o0[1]], [s0[0], y0, s0[1]]], [inRect(U, a1, 0), inRect(U, a1, 0.1), inRect(U, a0, 0.1), inRect(U, a0, 0)]]);   // bottom
  }
  for (const [s0, o0] of [[path[0], outer[0]], [path.at(-1), outer.at(-1)]])   // the two free ends
    list.push([[[s0[0], y0, s0[1]], [o0[0], y0, o0[1]], [o0[0], y1, o0[1]], [s0[0], y1, s0[1]]], [inRect(U, 0, 0), inRect(U, 0.03, 0), inRect(U, 0.03, 1), inRect(U, 0, 1)]]);
  const g = quads(list);
  // Each quad was given in its own winding; turn any that faces the wrong way: tops up, bottoms down, faces outward, ends along
  const pos = g.attributes.position, idx = g.index.array, ends = [path[0], path.at(-1)], endDir = [[path[0][0] - path[1][0], path[0][1] - path[1][1]], [path.at(-1)[0] - path.at(-2)[0], path.at(-1)[1] - path.at(-2)[1]]];
  for (let t2 = 0; t2 < idx.length; t2 += 3) {
    const v = [0, 1, 2].map((k) => new THREE.Vector3().fromBufferAttribute(pos, idx[t2 + k]));
    const nrm = v[1].clone().sub(v[0]).cross(v[2].clone().sub(v[0])), c = v[0].clone().add(v[1]).add(v[2]).multiplyScalar(1 / 3);
    let dot;
    if (Math.abs(nrm.y) > Math.hypot(nrm.x, nrm.z)) dot = nrm.y * Math.sign(c.y - yMid);
    else {
      const e = ends.findIndex((q) => Math.hypot(c.x - q[0], c.z - q[1]) < off * 0.8), cl = Math.hypot(c.x, c.z);
      const dR = (nrm.x * c.x + nrm.z * c.z) / cl, dE = e >= 0 ? (nrm.x * endDir[e][0] + nrm.z * endDir[e][1]) / Math.hypot(...endDir[e]) : 0;
      dot = Math.abs(dE) > Math.abs(dR) ? dE : dR;
    }
    if (dot < 0) { const a = idx[t2 + 1]; idx[t2 + 1] = idx[t2 + 2]; idx[t2 + 2] = a; }
  }
  return g;
}

function mergeAll(geos) {
  const pos = [], nor = [], uv = [], idx = [];
  for (const g of geos) {
    const b = pos.length / 3;
    pos.push(...g.attributes.position.array); nor.push(...g.attributes.normal.array); uv.push(...g.attributes.uv.array);
    idx.push(...g.index.array.map((i) => i + b));
  }
  const m = new THREE.BufferGeometry();
  m.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  m.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  m.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  m.setIndex(idx);
  return m;
}

// ---------- Texture ----------

// Tints, as the range's build reads them: the `tints` option first, then picks by zone name (unless a pick has that name), then
// the variant's own tints, then the spec's first color. guess 14: what each color word looks like.
const COLOR = {
  blue: "#1f4c8c", black: "#1c1c1e", red: "#a2252b", green: "#2e6a3b", yellow: "#d8a520", gray: "#7a7e82", white: "#e9e6dd",
  "red-brown": "#6f3824",
};
function tintsOf(facts, variant, picks = {}, tints = {}) {
  const own = { ...(facts.tints || {}), ...(facts.variants?.[variant]?.tints || {}) }, out = {};
  for (const [zone, words] of Object.entries(own)) {
    const word = tints[zone] ?? (facts.picks?.[zone] == null ? picks[zone] : undefined) ?? String(words).split(/\s+or\s+|,\s*/)[0].trim();
    out[zone] = COLOR[word] ?? (/^#[0-9a-f]{6}$/i.test(word) ? word : "#888888");
  }
  return out;
}
const shade = (hex, f) => "#" + [1, 3, 5].map((i) => Math.min(255, Math.round(parseInt(hex.slice(i, i + 2), 16) * f)).toString(16).padStart(2, "0")).join("");

const cache = new Map();
function textures(look) {
  const key = JSON.stringify(look);
  if (!cache.has(key)) {
    if (cache.size > 30) cache.delete(cache.keys().next().value);
    cache.set(key, { color: canvasTexture(look.n, (ctx) => paint(ctx, look)), normal: look.hasLid ? lidNormal(look) : null });
  }
  return cache.get(key);
}

function paint(ctx, { L, n, tint, stencil, diamond, spill, bungs, damage, dmg, hasLid }) {
  const { H, ch, Rb } = L;
  const fill = (rect, color) => { ctx.fillStyle = color; ctx.fillRect(rect[0] * n, rect[1] * n, (rect[2] - rect[0]) * n, (rect[3] - rect[1]) * n); };
  const disc = ([u, v, r], color, f = 1) => { ctx.fillStyle = color; ctx.beginPath(); ctx.arc(u * n, v * n, r * f * n, 0, 7); ctx.fill(); };
  const ring = ([u, v, r], f, color, w) => { ctx.strokeStyle = color; ctx.lineWidth = w; ctx.beginPath(); ctx.arc(u * n, v * n, r * f * n, 0, 7); ctx.stroke(); };
  const B = UV.body, vOf = (y) => B[1] + (B[3] - B[1]) * ((y - ch) / (H - 2 * ch)), uOf = (deg) => 0.5 + deg / 360;
  const pxUp = (n * (B[3] - B[1])) / (H - 2 * ch), pxRound = n / (Math.PI * 2 * Rb);   // pixels per mm up the drum and round it
  const drum = tint.drum;

  ctx.fillStyle = drum; ctx.fillRect(0, 0, n, n);   // guess 14: the whole drum painted, heads, chimes and hoops too
  fill(UV.inside, tint.inside); disc(UV.floor, tint.inside, 1.03);
  fill(UV.lever, shade(drum, 0.8));
  for (const k of ["largeSide", "smallSide"]) fill(UV[k], "#8f9295");   // the spec: the bungs are bare plated steel, gray
  disc(UV.largeTop, "#a3a6a9", 1.1); ring(UV.largeTop, 0.6, "#6d7073", 3);
  disc(UV.smallTop, "#a3a6a9", 1.1);
  fill(UV.broken, "#2a1e17");
  for (let i = 0; i < 40; i++) { const u = UV.broken[0] + ((i * 37) % 100) / 100 * (UV.broken[2] - UV.broken[0]), v = UV.broken[1] + ((i * 53) % 100) / 100 * (UV.broken[3] - UV.broken[1]); ctx.fillStyle = "#5b3a22"; ctx.fillRect(u * n, v * n, 4, 3); }

  // The stencil (the spec): one ink, between the hoops, 100 degrees round on the front. A made-up name and made-up warnings.
  // Letters 25 mm tall or more (map part 3: a brand needs about 25 mm to read at 2 m).
  const text = (t, deg, y, tall, color, maxDeg) => {
    ctx.save(); ctx.translate(uOf(deg) * n, vOf(y) * n); ctx.scale(1, -1);
    ctx.font = `800 ${Math.round(tall * pxUp * 1.35)}px sans-serif`;
    const want = (maxDeg / 360) * n, w = ctx.measureText(t).width * (pxRound / pxUp);
    ctx.scale((pxRound / pxUp) * Math.min(1, want / w), 1);
    ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillStyle = color; ctx.fillText(t, 0, 0); ctx.restore();
  };
  if (stencil && damage !== "burned") {
    const y0 = stencil.lo * H, y1 = stencil.hi * H, span = y1 - y0;
    text("PROBE OIL CO.", 0, y0 + span * 0.72, 45, tint.print, stencil.deg * 0.95);
    text("LUBRICATING OIL", 0, y0 + span * 0.42, 28, tint.print, stencil.deg * 0.8);
    text("KEEP SEALED  NO SMOKING", 0, y0 + span * 0.15, 25, tint.print, stencil.deg * 0.95);
  }
  // The hazard diamond switch: a square sticker on one corner, orange and black, a made-up sign
  if (diamond && damage !== "burned") {
    const uc = uOf(diamond.mid), vc = vOf(((diamond.lo + diamond.hi) / 2) * H), du = (diamond.deg / 2 / 360), dv = vOf(diamond.hi * H) - vc;
    const dia = (f, c) => { ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo((uc - du * f) * n, vc * n); ctx.lineTo(uc * n, (vc + dv * f) * n); ctx.lineTo((uc + du * f) * n, vc * n); ctx.lineTo(uc * n, (vc - dv * f) * n); ctx.closePath(); ctx.fill(); };
    dia(1, "#141414"); dia(0.88, "#e8731e");
    ctx.save(); ctx.translate(uc * n, (vc - dv * 0.1) * n); ctx.scale(pxRound / pxUp, -1); ctx.font = `900 ${Math.round(dv * n * 0.55)}px sans-serif`; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillStyle = "#141414"; ctx.fillText("PT", 0, 0); ctx.restore();
  }
  // The bungs' places on the top head; a missing one's hole printed dark (guess 10: 0.75 of the plug across)
  const head = UV.topHead, onHead = (x, z) => [head[0] + (x / Rb) * head[2], head[1] + (z / Rb) * head[2]];
  for (const b of bungs) if (b.missing) { const [u, v] = onHead(b.x, 0); disc([u, v, ((b.d / 2) * 0.75 / Rb) * head[2]], "#0d0d0d"); }
  // Spill streaks (the switch): dark oil from the large bung across the head to +X, over the top chime and down the body
  if (spill) {
    const lb = bungs.find((b) => b.name === "large bung"), oil = "rgba(18,13,9,0.88)";
    const [u0, v0] = onHead(lb.x, 0), [u1] = onHead(Rb, 0);
    ctx.fillStyle = oil; ctx.beginPath(); ctx.moveTo(u0 * n, (v0 - 0.006) * n); ctx.lineTo(u1 * n, (v0 - 0.012) * n); ctx.lineTo(u1 * n, (v0 + 0.014) * n); ctx.lineTo(u0 * n, (v0 + 0.007) * n); ctx.fill();
    for (const k of ["top drop", "top flat", "top outer", "top step"]) { const rc = UV[k]; ctx.fillStyle = oil; ctx.fillRect((0.735) * n, rc[1] * n, 0.03 * n, (rc[3] - rc[1]) * n); }
    for (const [du, len, w] of [[-0.01, 0.55, 9], [0, 0.32, 6], [0.012, 0.78, 8], [0.022, 0.2, 5], [-0.02, 0.4, 4]]) {
      const u = (0.75 + du) * n, top = B[3] * n, bot = (B[3] - (B[3] - B[1]) * len) * n;
      ctx.fillStyle = oil; ctx.fillRect(u - w / 2, bot, w, top - bot); ctx.beginPath(); ctx.ellipse(u, bot, w * 0.7, w, 0, 0, 7); ctx.fill();
    }
  }

  // ---- Damage paint
  let seed = 11; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  if (damage === "burned") {   // the spec: the paint burns off to dark, blistered steel
    ctx.fillStyle = "rgba(30,24,21,0.9)"; ctx.fillRect(0, 0, n, n);
    for (let i = 0; i < 1400; i++) { const g = 55 + rnd() * 45; ctx.fillStyle = `rgba(${g + 20},${g + 8},${g},${0.2 + rnd() * 0.4})`; ctx.beginPath(); ctx.ellipse(rnd() * n, rnd() * n, 1.5 + rnd() * 6, 1 + rnd() * 4, rnd() * 3, 0, 7); ctx.fill(); }
    for (let i = 0; i < 300; i++) { ctx.fillStyle = `rgba(120,62,30,${0.2 + rnd() * 0.3})`; ctx.beginPath(); ctx.arc(rnd() * n, rnd() * n, 1 + rnd() * 3, 0, 7); ctx.fill(); }   // blisters going to rust
  }
  if (damage === "rusted through") {   // ragged brown round the holes, rust along the bottom chime and low on the body
    const rust = (u, v, rx, ry) => { for (let i = 0; i < 26; i++) { ctx.fillStyle = `rgba(${110 + rnd() * 50},${50 + rnd() * 25},${20 + rnd() * 15},${0.5 + rnd() * 0.4})`; ctx.beginPath(); ctx.ellipse((u + (rnd() - 0.5) * rx * 2) * n, (v + (rnd() - 0.5) * ry * 2) * n, rx * n * (0.3 + rnd() * 0.5), ry * n * (0.3 + rnd() * 0.5), rnd() * 3, 0, 7); ctx.fill(); } };
    for (const h of dmg.holes) rust(h.a / (2 * Math.PI) + 0.5, vOf(h.y), (h.rad * 1.9) * pxRound / n, (h.rad * 1.9) * pxUp / n);
    for (const k of ["bottom outer", "bottom underside", "bottom step"]) { const rc = UV[k]; ctx.fillStyle = "rgba(122,58,24,0.75)"; ctx.fillRect(0, rc[1] * n, n, (rc[3] - rc[1]) * n); }
    ctx.fillStyle = "rgba(120,58,26,0.45)"; ctx.fillRect(0, B[1] * n, n, (vOf(ch + 120) - B[1]) * n);
  }
  if (damage === "dented" && dmg.dents) {   // the shared lists: a dent on a big plain face is darkened inside. guess 15: up to 45%
    for (const d of dmg.dents) {           // darker at its middle, fading to nothing at its edge
      ctx.save(); ctx.translate(uOf((d.a * 180) / Math.PI) * n, vOf(d.y) * n); ctx.scale(d.rad * pxRound, d.rad * pxUp);
      const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
      g.addColorStop(0, "rgba(0,0,0,0.45)"); g.addColorStop(0.5, "rgba(0,0,0,0.25)"); g.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, 1, 0, 7); ctx.fill(); ctx.restore();
    }
  }
  if (damage === "shot") {   // bare steel round each entry hole, where the paint flaked off
    for (const e of dmg.entry || []) { ctx.fillStyle = "#9b9a96"; ctx.beginPath(); ctx.ellipse(uOf((e.a * 180) / Math.PI) * n, vOf(e.y) * n, 14 * pxRound, 14 * pxUp, 0, 0, 7); ctx.fill(); ctx.fillStyle = "#1a1512"; ctx.beginPath(); ctx.ellipse(uOf((e.a * 180) / Math.PI) * n, vOf(e.y) * n, 7 * pxRound, 7 * pxUp, 0, 0, 7); ctx.fill(); }
  }
}

// The lid's two pressed rings (the spec, draft 0.3): in the normal map at 0.86 and 0.93 of its radius. guess 6 (draft 0.3): the
// lid's own radius reaches the curl's outside, since it lies over the curl; each ring is a raised bead 10 mm wide and 1.5 mm high.
// Everything else on the sheet is flat.
function lidNormal({ L, n, kDisc }) {
  const c = document.createElement("canvas"); c.width = c.height = n;
  const ctx = c.getContext("2d"), img = ctx.createImageData(n, n), d = img.data;
  for (let i = 0; i < n * n; i++) { d[i * 4] = 128; d[i * 4 + 1] = 128; d[i * 4 + 2] = 255; d[i * 4 + 3] = 255; }
  const [cu, cv, rad] = UV.lid, radPx = rad * kDisc * n, mmPerPx = L.Rb / radPx, lidR = L.Rc, beads = [0.86 * lidR, 0.93 * lidR], w = 5, hh = 1.5;
  for (let row = 0; row < n; row++) for (let x = 0; x < n; x++) {
    const v = 1 - (row + 0.5) / n, du = (x + 0.5 - cu * n), dv = (v * n - cv * n), rp = Math.hypot(du, dv);
    if (rp > radPx + 2 || rp < 1) continue;
    const r = rp * mmPerPx;
    let dh = 0;   // dh/dr, mm per mm
    for (const b of beads) if (Math.abs(r - b) < w) dh += -hh * (Math.PI / (2 * w)) * Math.sin((Math.PI * (r - b)) / w);   // h = hh cos²(π(r - b) / 2w)
    if (!dh) continue;
    const gx = (dh * du) / rp, gy = (dh * dv) / rp, k = 1 / Math.hypot(gx, gy, 1), o = (row * n + x) * 4;
    d[o] = (-gx * k * 0.5 + 0.5) * 255; d[o + 1] = (-gy * k * 0.5 + 0.5) * 255; d[o + 2] = (k * 0.5 + 0.5) * 255;
  }
  ctx.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c);   // flipY on, like the color texture, so row 0 is v = 1
  t.colorSpace = THREE.NoColorSpace;
  return t;
}

// ---------- Measuring ----------

// The spec's sizes, from the mesh alone. Diameters at the corners and across the flats (builder notes).
export function measure(model) {
  const { group, sides, L } = model;
  const of = (name) => points(group, (o) => o.name === name);
  const out = {}, val = (name, v, part) => (out[name] = { value: v * 1000, part });
  const flat = (d) => d * Math.cos(Math.PI / sides);
  const lower = of("lower hoop"), upper = of("upper hoop"), body = of("body"), bottom = of("bottom chime");
  const R = Math.max(...lower.map((p) => p.r), ...upper.map((p) => p.r)), Rb = Math.max(...body.map((p) => p.r));
  out.diameter = { corners: R * 2000, flats: flat(R * 2000), part: "hoop peaks" };
  const all = points(group, (o) => o.isMesh);
  if (model.showCurl) { const curl = of("curl"); val("height", Math.max(...curl.map((p) => p.y)) + (L.H - L.curlTop) / 1000, "the curl's top plus 6 mm (the clamp ring's top, off)"); }
  else val("height", Math.max(...all.map((p) => p.y)), "top");
  val("hoop stand-out", R - Rb, "hoops");
  val("hoop band", Math.max(...lower.map((p) => p.y)) - Math.min(...lower.map((p) => p.y)), "lower hoop");
  const peak = lower.filter((p) => p.r > R - 1e-6);
  val("hoop rise", peak.reduce((s, p) => s + p.y, 0) / peak.length, "lower hoop");
  const Rc = Math.max(...bottom.map((p) => p.r));
  val("chime stand-out", Rc - Rb, "bottom chime");
  val("chime height", Math.max(...bottom.filter((p) => p.r > Rc - 1e-6).map((p) => p.y)), "bottom chime");
  const top = of("top head");
  if (top.length) { val("head recess", Math.max(...all.map((p) => p.y)) - Math.min(...top.map((p) => p.y)), "top head"); out["head recess, bottom"] = { value: Math.min(...of("bottom head").map((p) => p.y)) * 1000, part: "bottom head" }; }
  else val("head recess", Math.min(...of("bottom head").map((p) => p.y)), "bottom head");
  const ringP = of("clamp ring");
  if (ringP.length) {
    val("ring stand-out", Math.max(...ringP.map((p) => p.r)) - Rb, "clamp ring's corners less the body's");
    val("ring height", Math.max(...ringP.map((p) => p.y)) - Math.min(...ringP.map((p) => p.y)), "clamp ring");
    const lid = of("lid");
    if (lid.length) val("lid below ring", Math.max(...ringP.map((p) => p.y)) - Math.max(...lid.map((p) => p.y)), "lid");
    // The lever's length along the ring: its back edge, the points lying on the ring's polygon, in order round the drum
    const Rr = Math.max(...ringP.map((p) => p.r)), n = sides, onRing = (q) => { const a = Math.atan2(q.x, q.z), f = Math.floor((a + Math.PI) / ((2 * Math.PI) / n)), mid = -Math.PI + (f + 0.5) * ((2 * Math.PI) / n); return Math.abs(q.r - (Rr * Math.cos(Math.PI / n)) / Math.cos(a - mid)) < 0.0003; };
    const lev = of("lever"), y0 = Math.min(...lev.map((p) => p.y));
    const back = [...new Map(lev.filter((q) => Math.abs(q.y - y0) < 1e-6 && onRing(q)).map((q) => [`${q.x.toFixed(5)},${q.z.toFixed(5)}`, q])).values()].sort((a, b) => Math.atan2(a.x, a.z) - Math.atan2(b.x, b.z));
    if (back.length > 1) val("lever length", back.slice(1).reduce((t, q, i) => t + Math.hypot(q.x - back[i].x, q.z - back[i].z), 0), "lever, along the ring");
  }
  return out;
}

// ---------- Range test ----------

// One corner of the ranges: which parts can't fit together.
export function fits(spec, sizes) {
  const { L, stencil, diamond, bungs } = plan(spec, { variant: null, sizes });
  const { H, ch, hb, lowY, upY, Rb, R, Rc, rec } = L, problems = [];
  if (lowY - hb / 2 <= ch) problems.push("the lower hoop reaches down into the bottom chime");
  if (upY + hb / 2 >= H - ch) problems.push("the upper hoop reaches up into the top chime");
  if (upY - hb / 2 <= lowY + hb / 2) problems.push("the two hoops overlap");
  if (Rc > R) problems.push("the chimes stand out past the hoops");
  for (const [name, band] of [["stencil", stencil], ["hazard diamond", diamond]]) if (band && (band.lo * H < lowY + hb / 2 || band.hi * H > upY - hb / 2)) problems.push(`the ${name} crosses a hoop`);
  for (const b of bungs) {
    if (Math.abs(b.share) * L.D + b.d / 2 > Rb) problems.push(`the ${b.name} reaches past the top head's edge`);
    if (b.h >= rec) problems.push(`the ${b.name} stands above the chime's top`);
  }
  if (rec >= H / 2) problems.push("the heads meet");
  return problems;
}

// Named parts (builder notes): the drum's wall is the body; the chimes, heads, hoops and curl are fixed details; the bungs, lid and
// clamp ring loose parts. The lever is part of the clamp ring's phrase. The opened inside wall is the body's, its floor the bottom
// head's; a damaged drum's inner band is the body's.
const PART_OF = (name) => ({
  lever: "clamp ring", "inside wall": "body", "inner band": "body", "inside floor": "bottom head", "inner floor": "bottom head",
  "inner ceiling head": "top head", "inner ceiling lid": "lid",
})[name] ?? name;

export function build(spec, options = {}) {
  const model = buildModel(spec, options);
  nameParts(model.group, PART_OF);
  return model;
}
