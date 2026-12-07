// Probe: paint can, second round, with a quick check on draft 0.5. Builds both variants, both states and one damage from spec.json, and measures them back.
// Built only from the spec, the shared lists, the map's rules (parts 3 and 6) and the spun profile recipe page. Each "guess N" is
// explained in report.md. A variant's differences are read from resolve() and its `without`, never from its name.
import { THREE, mm, resolve, spin, finish, points, canvasTexture, nameParts, point, detailAt, marker } from "../tools/probe.js";

export const damages = ["crushed from the side"];   // the one damage this probe builds
export const showcase = ["gallon", "quart"];

// The shared lists: small objects take 10 to 16 sides and are built at 12; the steps move from there.
export const AS_BUILT_SIDES = 12;
const THIN = 6;   // the shared lists: thin tubes and rods, like the bail wire and its grip, take 6 sides

// Triangle steps, in the shared lists' order. Rule 1: the ears and bail are must-haves on the gallon, and the grip has its own sizes
// and stands out of the outline, so nothing small goes into the texture. Rule 2: the can has no curves. Rule 3: the bail and grip are
// already 6-sided. Rule 4: the opened inside is already one band and a floor. Rule 5: the top seam's flat top and inner drop become
// one bevel. Rule 6: the can goes to the class's lowest count, 10.
// Going up runs backwards (agreed 2026-12-06): the class's top count in one step, then small round parts back to 12 sides. The
// spec's exception keeps the lid's groove in the texture, so no step models it (agreed 2026-12-06).
export const ladder = {
  down: [
    // step guess: the rolled top seam's flat top and its drop to the band are its rounded inner edge, so rule 5 makes them one bevel
    { rule: 5, what: "the top seam's flat top and inner drop become one bevel, from the seam's top edge to the band", set: { seamBevel: true } },
    { rule: 6, what: "the can drops from 12 sides to 10, the small class's lowest", set: { sides: 10 } },
  ],
  up: [
    { rule: 6, what: "the can goes from 12 sides to 16, the small class's top", set: { sides: 16 } },
    { rule: 3, what: "the bail wire and the grip go from 6 sides to 12", set: { thin: 12 } },
  ],
};

// Picks and switches when the browser sends none. The template: a pick's default is its first option, and a switch starts off.
// extra.mjs changes these for its shots and counts.
export const options = { finish: "plated", "paint left": "none", grip: false, drips: false };

// The sizes a variant's `without` drops (format 6): read from its block, not its name.
const withoutOf = (spec, variant) => new Set((spec.facts.variants?.[variant]?.without || []).map((w) => String(w).split(",")[0].trim()));

// Everything the spec doesn't give in one number, worked out from what it does. Metres.
function layout(s) {
  const R = mm(s.diameter / 2), H = mm(s.height), sw = mm(s["seam width"]), sh = mm(s["seam height"]);
  const Rb = R - sw;                                   // the spec's Shape: the body's diameter is the diameter less two seam widths
  const rl = mm(s["lid diameter"] / 2), ro = mm(s["opening diameter"] / 2), lb = mm(s["lid below seam"]);
  const topY = H - lb;                                 // the spec: the band is level with the lid's top
  const earW = mm(s["ear width"] ?? 0), earH = mm(s["ear height"] ?? 0), earD = mm(s["ear depth"] ?? 0);
  const earY = H - sh - earH / 2;                      // the spec: the ears' tops touch the top seam
  return { R, H, sw, sh, Rb, rl, ro, lb, topY, earW, earH, earD, earY };
}

function buildModel(spec, { variant, state = "sealed", damage = null, sizes = {}, picks = {}, switches: flipped = {}, step = 0, skip = [], tints = {} }) {
  const r = resolve(spec.facts, variant, sizes, { picks, switches: flipped });
  const without = withoutOf(spec, variant);
  const s = Object.fromEntries(Object.entries(r.sizes).filter(([k]) => !without.has(k)));
  const { material, loose, fixed } = r;
  const detail = damage ? {} : detailAt(ladder, step, skip);   // damaged builds stay as built
  const o = { ...options, ...r.picks };                   // picks given, in the spec's words
  const on = (name) => r.switches.includes(name) && (flipped[name] ?? options[name]) === true;   // a switch starts off
  const named = [];   // every place the build had to know the variant by name
  const cls = spec.classes[variant]?.class ?? "small";
  const [loSides, hiSides] = [spec.shared.classTable[cls].sides[0], spec.shared.classTable[cls].sides.at(-1)];
  const sides = Math.min(Math.max(detail.sides ?? AS_BUILT_SIDES, loSides), hiSides);
  const thin = detail.thin ?? THIN;
  // step guess: a flat disc's UVs shrink inside the 12-sided one at any other count, so no step uses a texel the model as built doesn't
  const k = sides === AS_BUILT_SIDES ? 1 : Math.cos(Math.PI / AS_BUILT_SIDES);
  if (damage) state = "opened";                           // the spec: crushed cans are opened
  const L = layout(s);
  const { R, H, sh, Rb, rl, ro, topY } = L;
  // guess 19: crushed from the side squeezes the body's middle to 60% across X and bulges it 15% along Z, inside the shared lists'
  // range. Seams hold their shape.
  const dent = (y) => Math.sin(Math.PI * THREE.MathUtils.clamp((y - sh) / (H - 2 * sh), 0, 1));
  const squeeze = (y) => 1 - 0.4 * dent(y), bulge = (y) => 1 + 0.15 * dent(y);
  const hasBail = loose.includes("bail"), hasEars = fixed.includes("ears"), hasLid = loose.includes("lid") && state !== "opened";   // the lid: "gone when opened"
  const grip = on("grip") && hasBail;
  const drips = on("drips");
  const extra = damage ? 4 : 0;                           // guess 19: damage adds 4 body rings to bend
  // The spec: on cans under about 100 mm the band is under 2 mm and goes in the texture (shared lists: thin parts).
  const bandMM = (s.diameter - 2 * s["seam width"] - s["lid diameter"]) / 2, bandPrinted = hasLid && bandMM < 2;

  // ---------- The can's walls, one section per face band so edges stay hard. Each named part is its own mesh ----------
  const meshes = new Map();   // name -> geometries
  const sec = (name, profile, uv, opts) => { const g = spin(profile, sides, uv, opts); meshes.set(name, [...(meshes.get(name) || []), g]); return g; };
  const strip = (v0, v1) => ({ rect: [0, v0, 1, v1] });
  const disc = ([u, v, rad]) => ({ polar: [u, v, rad * k] });

  sec("body", [[0, 0], [R, 0]], disc(UV.bottom));                               // the spec: the flat bottom is level with the seam's lower edge
  sec("bottom seam", [[R, 0], [R, sh]], strip(0.452, 0.468));                   // ring 1 to ring 2
  sec("bottom seam", [[R, sh], [Rb, sh]], strip(0.476, 0.486));                 // ring 3, a flat step in, at the same height
  const wall = [];
  for (let i = 0; i <= extra + 1; i++) wall.push([Rb, sh + ((H - 2 * sh) * i) / (extra + 1)]);
  sec("body", wall, strip(0.502, 0.998), { fractions: wall.map((_, i) => i / (extra + 1)) });   // ring 3 to ring 4: the label
  sec("top seam", [[Rb, H - sh], [R, H - sh]], strip(0.436, 0.446));            // ring 4 to ring 5, a flat step out
  sec("top seam", [[R, H - sh], [R, H]], strip(0.418, 0.432));                  // ring 5 to ring 6
  if (detail.seamBevel) sec("top seam", [[R, H], [Rb, topY]], strip(0.404, 0.412));   // a triangle step: one bevel, on the seam top's own spot
  else {
    sec("top seam", [[R, H], [Rb, H]], strip(0.404, 0.412));                    // the spec: its top a flat ring as wide as the seam stands out
    sec("top seam", [[Rb, H], [Rb, topY]], strip(0.390, 0.398));                // guess 3: an upright inner face down to the band
  }
  // guess 5: sealed, the band runs out to the lid's edge and the part under the lid is left out; opened, to the opening's edge
  const inner = hasLid ? rl : ro;
  if (!bandPrinted) sec("band", [[Rb, topY], [inner, topY]], strip(0.356, 0.382));

  const floorY = o["paint left"] === "dried halfway up" ? H / 2 : sh;           // guess 14
  if (state === "opened") {
    // The spec: the inside wall drops straight from the opening's edge to the floor; the ledge under the band is left out.
    // guess 19: the inside wall bends with the outside one, so damage rings go in both, at the same heights
    const inWall = [[ro, topY], ...wall.map((p) => p[1]).filter((y) => damage && y < H - sh - 1e-9 && y > floorY + 1e-9).reverse().map((y) => [ro, y]), [ro, floorY]];
    sec("body", inWall, strip(0.222, 0.346));
    sec("body", [[ro, floorY], [0, floorY]], disc(UV.floor));
  }

  // ---------- The lid, pressed in: its top level with the band ----------
  if (hasLid) sec("lid", [[bandPrinted ? Rb : rl, topY], [0, topY]], { polar: [UV.lid[0], UV.lid[1], UV.lid[2] * k * (bandPrinted ? Rb / rl : 1)] });   // the groove is printed (the spec's exception)

  // ---------- Ears and bail ----------
  const parts = [];   // [name, geometries]
  if (hasEars) for (const side of [-1, 1]) parts.push([side < 0 ? "ear left" : "ear right", ear(side, Rb - mm(3), Rb + L.earD, L.earY, L.earW / 2, L.earH / 2, UV.metal)]);
  if (hasBail) {
    const w = mm(s["bail wire"] / 2), gl = mm(s["grip length"] / 2), gr = mm(s["grip diameter"] / 2), drop = mm(s["bail drop"]);
    const front = Rb + (grip ? gr : w);                 // the spec: its middle rests on the body (on the grip, where there is one)
    const hug = Rb + w;                                 // guess 9: bent in five straight pieces that follow the can
    const pivot = Rb + L.earD;
    const at = (x, y, z) => new THREE.Vector3(x, y, z);
    const p60 = (side) => at(side * hug * Math.sin(Math.PI / 3), L.earY - drop * 0.5, hug * Math.cos(Math.PI / 3));
    // The spec: the bail drop runs from the ears' middle, where the wire hooks, down to the wire's middle line at the bail's lowest
    // point; the straight middle is the grip length, the grip's tube when the grip is on, bare wire when it isn't
    const path = [at(-pivot, L.earY, 0), p60(-1), at(-gl, L.earY - drop, front), at(gl, L.earY - drop, front), p60(1), at(pivot, L.earY, 0)];
    if (damage) {                                       // guess 19: the bail isn't bent: its ends move in with the ears, its middle out with the bulge
      path[0].x *= squeeze(L.earY); path[5].x *= squeeze(L.earY);
      for (const p of path) p.z *= bulge(p.y);
    }
    if (grip) {                                         // guess 9: the wire under the grip is left out
      parts.push(["bail", [tube(path.slice(0, 3), w, thin, UV.wire), tube(path.slice(3), w, thin, UV.wire)]]);
      parts.push(["grip", [tube(path.slice(2, 4), gr, thin, UV.grip), cap(path[2], path[3], gr, thin, UV.grip), cap(path[3], path[2], gr, thin, UV.grip)]]);
    } else parts.push(["bail", [tube(path, w, thin, UV.wire)]]);
  }

  if (damage) for (const g of [...[...meshes.values()].flat(), ...parts.filter(([n]) => n.startsWith("ear")).flatMap(([, list]) => list)]) {
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const y = p.getY(i); p.setX(i, p.getX(i) * squeeze(y)); p.setZ(i, p.getZ(i) * bulge(y)); }
  }

  // ---------- Texture and material ----------
  // guess 20: one material, one roughness and metalness for paper, paint and bare tin alike
  const texSize = spec.shared.classTable[cls].texture;
  // The spec: a plated can's paper label stops short of each seam by the label margin; a painted can is printed up to the seams.
  const labelMargin = o.finish === "painted" ? 0 : s["label margin"];
  const tint = tintsOf(spec.facts, variant, { ...picks, ...tints });
  const art = { s, L, o, drips, state, k, wallMM: s.height - 2 * s["seam height"], roundMM: Math.PI * (s.diameter - 2 * s["seam width"]), bandPrinted, labelMargin, tint };
  const { texture, canvas } = canvasTexture(texSize, (ctx, n) => paint(ctx, n, art));
  const mat = new THREE.MeshStandardMaterial({ map: texture, metalness: 0.35, roughness: 0.45, name: material });
  const group = new THREE.Group();
  group.name = "paint can";
  // The spec's six rings, for outline editing (map part 6), each at its front point, named as the spec's Shape names them
  // (without "the" and "'s", as every probe writes ring ids).
  group.userData.points = [
    ["bottom seam bottom", "bottom seam", [R, 0]], ["bottom seam top", "bottom seam", [R, sh]], ["body bottom", "body", [Rb, sh]],
    ["body top", "body", [Rb, H - sh]], ["top seam bottom", "top seam", [R, H - sh]], ["top seam top", "top seam", [R, H]],
  ].map(([id, mesh, [rad, y]]) => point(id, mesh, "ring", [0, y, rad]));
  const add = (name, list) => { if (!list.length) return; finish(list); group.add(Object.assign(new THREE.Mesh(mergeAll(list), mat), { name })); };
  for (const [name, list] of meshes) add(name, list);
  for (const [name, list] of parts) add(name, list);
  if (bandPrinted) group.add(marker("band", [0, topY, (Rb + rl) / 2], "lid"));   // the spec: under 2 mm the band is printed, here on the lid's edge
  // The sizes this model should have. The lid's sizes go with the lid when opened; the opening shows only then.
  const want = { ...s };
  if (state === "opened") { delete want["lid diameter"]; delete want["lid below seam"]; delete want["lid groove depth"]; }
  else delete want["opening diameter"];
  if (!grip) { delete want["grip length"]; delete want["grip diameter"]; }
  if (o.finish === "painted") delete want["label margin"];   // printed up to the seams: no margin
  return { group, canvas, texSize, named, sides, thin, material, sizes: want, state, L, frontUV: [0.5, 0.75], frontMesh: "body", labelMargin, tint };
}

// Where each part sits on the one texture (v = 0 at the bottom). The label has the top half; gaps keep colors apart.
const UV = {
  bottom: [0.1, 0.1, 0.095], floor: [0.31, 0.1, 0.095], lid: [0.52, 0.1, 0.095],
  metal: [0.83, 0.13, 0.9, 0.18], wire: [0.92, 0.13, 0.99, 0.18], grip: [0.83, 0.02, 0.99, 0.11],
};

// ---------- Helpers ----------

// A six-sided ear on the left (-1) or right (+1), corners front and back, flat top and bottom (the spec): a plate of half width a and
// half height b, running out along x from x0 (inside the wall) to x1 (the ear depth out from the body wall).
function ear(side, x0, x1, y, a, b, uv) {
  const ring = [[a, 0], [a / 2, b], [-a / 2, b], [-a, 0], [-a / 2, -b], [a / 2, -b]];   // [z, dy]
  const make = (pos, uvs, idx) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
    g.setIndex(idx);
    return g;
  };
  const [u0, v0, u1, v1] = uv, tuv = (z, dy) => [u0 + (u1 - u0) * (0.5 + z / (2 * a)), v0 + (v1 - v0) * (0.5 + dy / (2 * b))];
  const face = make(ring.flatMap(([z, dy]) => [side * x1, y + dy, z]), ring.flatMap(([z, dy]) => tuv(z, dy)),
    [1, 2, 3, 4].flatMap((i) => (side > 0 ? [0, i + 1, i] : [0, i, i + 1])));
  const walls = ring.map((p, i) => {
    const q = ring[(i + 1) % 6], quad = side > 0 ? [0, 1, 2, 2, 1, 3] : [0, 2, 1, 2, 3, 1];
    return make([side * x0, y + p[1], p[0], side * x1, y + p[1], p[0], side * x0, y + q[1], q[0], side * x1, y + q[1], q[0]],
      [u0, v0, u0, v1, u1, v0, u1, v1], quad);
  });
  return [face, ...walls];
}

// Frames along a path: at each point, two directions across it.
function frames(path) {
  let prev = null;
  return path.map((p, i) => {
    const t = new THREE.Vector3();
    if (i > 0) t.add(p.clone().sub(path[i - 1]).normalize());
    if (i < path.length - 1) t.add(path[i + 1].clone().sub(p).normalize());
    t.normalize();
    let a = prev ? prev.clone() : Math.abs(t.y) < 0.9 ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(1, 0, 0);
    a.addScaledVector(t, -a.dot(t)).normalize();
    prev = a;
    return { p, t, a, b: t.clone().cross(a) };
  });
}

// A round rod of radius r swept along a path, open at both ends.
function tube(path, r, sides, [u0, v0, u1, v1]) {
  const pos = [], uvs = [], idx = [];
  frames(path).forEach(({ p, a, b }, i) => {
    for (let j = 0; j <= sides; j++) {
      const k = (j / sides) * Math.PI * 2;
      const q = p.clone().addScaledVector(a, r * Math.cos(k)).addScaledVector(b, r * Math.sin(k));
      pos.push(q.x, q.y, q.z); uvs.push(u0 + (u1 - u0) * (i / (path.length - 1)), v0 + (v1 - v0) * (j / sides));
    }
  });
  const at = (i, j) => i * (sides + 1) + j;
  for (let i = 0; i < path.length - 1; i++) for (let j = 0; j < sides; j++) idx.push(at(i, j), at(i, j + 1), at(i + 1, j), at(i, j + 1), at(i + 1, j + 1), at(i + 1, j));
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  g.setIndex(idx);
  g.userData.ring = sides;
  return g;
}

// The flat end of a rod at `end`, facing away from `other`. Its UVs keep to the inscribed circle of the 6-sided cap, so more sides
// use no new texels.
function cap(end, other, r, sides, [u0, v0, u1, v1]) {
  const t = end.clone().sub(other).normalize();
  const a = new THREE.Vector3(0, 1, 0); a.addScaledVector(t, -a.dot(t)).normalize();
  const b = t.clone().cross(a), pos = [], uvs = [], idx = [], f = sides === THIN ? 0.5 : 0.5 * Math.cos(Math.PI / THIN);
  for (let j = 0; j < sides; j++) {
    const k = (j / sides) * Math.PI * 2, q = end.clone().addScaledVector(a, r * Math.cos(k)).addScaledVector(b, r * Math.sin(k));
    pos.push(q.x, q.y, q.z); uvs.push(u0 + (u1 - u0) * (0.5 + f * Math.cos(k)), v0 + (v1 - v0) * (0.5 + f * Math.sin(k)));
  }
  for (let i = 1; i < sides - 1; i++) idx.push(0, i, i + 1);
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  g.setIndex(idx);
  return g;
}

function mergeAll(geos) {
  const pos = [], nor = [], uv = [], idx = [];
  for (const g of geos) {
    const base = pos.length / 3;
    pos.push(...g.attributes.position.array); nor.push(...g.attributes.normal.array); uv.push(...g.attributes.uv.array);
    idx.push(...g.index.array.map((i) => i + base));
  }
  const m = new THREE.BufferGeometry();
  m.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  m.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  m.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  m.setIndex(idx);
  return m;
}

// The tints (the template): each zone's color is the one chosen in the browser (sent by zone name, in the tints or the picks), else
// the variant's own first color, else the object's first (blue label, white paint). "others" only says more colors are open.
// guess 18: what each color word looks like, label art, the grip's color and the drips are placeholders.
const TINT = { blue: "#2f5f9e", red: "#a8262d", white: "#f2f0ea" };
const PAINT = { white: "#f4f4f0" };
const firstWord = (list) => String(list ?? "").split(/,\s*(?:or\s+)?|\s+or\s+/).map((w) => w.trim()).filter((w) => w && w !== "others")[0];
function tintsOf(facts, variant, chosen = {}) {
  const own = facts.variants?.[variant]?.tints || {}, out = {};
  for (const [zone, list] of Object.entries(facts.tints || {})) {
    const word = chosen[zone] ?? firstWord(own[zone]) ?? firstWord(list);
    out[zone] = String(word).startsWith("#") ? word : (zone === "paint" ? PAINT[word] ?? TINT[word] : TINT[word]) ?? "#888888";
  }
  return out;
}
const dark = (hex) => { const v = parseInt(String(hex).slice(1), 16); return 0.299 * (v >> 16) + 0.587 * ((v >> 8) & 255) + 0.114 * (v & 255) < 140; };

// Brand letters 25 mm tall (the map's rule for reading at 2 m). The spec: the lid and seams are bare tin on both finishes.
function paint(ctx, n, { L, o, drips, state, k, wallMM, roundMM, bandPrinted, labelMargin, tint }) {
  const tin = "#c3c6c8", band = "#a9acae", insideTin = "#8e9092";
  const ink = dark(tint["label background"]) ? "#f4f2ea" : "#23201b", accent = tint["label background"] === TINT.red ? "#f4f2ea" : "#b8322a";
  const box = (u0, v0, u1, v1, c) => { ctx.fillStyle = c; ctx.fillRect(u0 * n, v0 * n, (u1 - u0) * n, (v1 - v0) * n); };
  const disc = ([u, v, r], c, f = 1) => { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(u * n, v * n, r * f * n + (f === 1 ? 3 : 0), 0, 7); ctx.fill(); };
  const ring = ([u, v, r], f, c, w) => { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath(); ctx.arc(u * n, v * n, r * f * n, 0, 7); ctx.stroke(); };

  box(0, 0, 1, 1, tin);
  box(0, 0.354, 1, 0.384, band);                                   // the flat band round the lid
  box(0, 0.388, 1, 0.400, band);
  box(0, 0.22, 1, 0.348, insideTin);                               // inside wall
  disc(UV.floor, o["paint left"] === "none" ? insideTin : tint.paint);
  if (o["paint left"] === "dried halfway up") box(0, 0.332, 1, 0.346, tint.paint);
  disc(UV.bottom, "#aeb1b3");
  const lid = [UV.lid[0], UV.lid[1], UV.lid[2] * k];
  disc(UV.lid, tin);
  if (bandPrinted) ring(lid, 0.985, band, 0.03 * n);                // the band, printed round the lid's edge
  ring(lid, bandPrinted ? 0.93 : 0.96, "#6f7274", 4);   // guess 6: the groove, printed just inside the lid's edge
  ring(lid, 0.985, "#808385", 2);                                   // the lid's edge

  // The label (the spec's tint note): on plated, a paper label between the seams, short of each by the label margin; on painted,
  // print up to the seams.
  const vpx = (0.496 * n) / wallMM, upx = n / roundMM;             // pixels per mm up the can and round it
  const gap = labelMargin * vpx / n;
  box(0, 0.502 + gap, 1, 0.998 - gap, tint["label background"]);
  const text = (t, u, v, tall, color) => {
    ctx.save(); ctx.translate(u * n, v * n); ctx.scale(upx / vpx, -1);
    ctx.font = `700 ${Math.round(tall * vpx * 1.35)}px sans-serif`; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillStyle = color; ctx.fillText(t, 0, 0); ctx.restore();
  };
  box(0, 0.6, 1, 0.62, accent); box(0, 0.9, 1, 0.915, accent);
  text("PROBE", 0.5, 0.78, 25, ink);
  text("PAINT", 0.5, 0.66, 16, accent);

  box(0.82, 0.12, 0.905, 0.185, "#8b8e91");                         // ears
  box(0.915, 0.12, 0.995, 0.185, "#6e7174");                        // bail wire
  box(0.82, 0.01, 0.995, 0.115, "#7a4a28");                         // grip: guess 18, wood brown

  if (drips) {   // guess 18: runs from the top seam down the body, wider at the foot, mostly on the front
    const runs = [[0.385, 0.34, 10], [0.41, 0.17, 6], [0.58, 0.26, 8], [0.665, 0.45, 12], [0.12, 0.2, 9], [0.86, 0.12, 14]];
    ctx.fillStyle = tint.paint;   // the spec: the paint tint colors the paint left and the drips
    for (const [u, len, w] of runs) {
      const y = 0.998 - len * 0.496;
      ctx.fillRect(u * n - w / 2, y * n, w, (0.998 - y) * n);
      ctx.beginPath(); ctx.ellipse(u * n, y * n, w * 0.65, w * 0.9, 0, 0, 7); ctx.fill();
      ctx.fillRect(u * n - w, 0.356 * n, w * 2, 0.08 * n);          // and over the seam and band above it
    }
  }
}

// ---------- Measuring ----------

const CAN = new Set(["body", "bottom seam", "top seam", "band"]);
// Measures the sizes the spec names, from the mesh alone. Round parts both at the corners and across the flats.
export function measure(model) {
  const { group, sides, thin, state } = model;
  const P = points(group, (o) => CAN.has(o.name));
  const H = Math.max(...P.map((p) => p.y)), R = Math.max(...P.map((p) => p.r));
  const out = {};
  const round = (name, diameter, n, part) => (out[name] = { corners: diameter * 1000, flats: diameter * Math.cos(Math.PI / n) * 1000, part });
  const val = (name, v, part) => (out[name] = { value: v * 1000, part });
  round("diameter", 2 * R, sides, "seams");
  val("height", H, "body");
  const wall = points(group, (o) => o.name === "body").filter((p) => p.y > 1e-6 && p.r > R * 0.9);
  const Rb = Math.max(...wall.map((p) => p.r));
  val("seam width", R - Rb, "seams");
  const top = points(group, (o) => o.name === "top seam").filter((p) => p.r > R - 1e-5);
  val("seam height", H - Math.min(...top.map((p) => p.y)), "top seam");
  const lid = group.getObjectByName("lid") ? points(group, (o) => o.name === "lid") : null;
  const band = points(group, (o) => o.name === "band");   // empty when the band is printed
  const printedBand = model.group.getObjectByName("band")?.userData.marker;
  if (lid && printedBand) { round("lid diameter", 2 * model.L.rl, sides, "printed"); val("lid below seam", H - Math.max(...lid.map((p) => p.y)), "lid"); }   // its edge is a printed line
  else if (lid) { round("lid diameter", 2 * Math.max(...lid.map((p) => p.r)), sides, "lid"); val("lid below seam", H - Math.max(...lid.map((p) => p.y)), "lid"); }
  else if (band.length) val("lid below seam", H - Math.max(...band.map((p) => p.y)), "band");
  if (state === "opened" && band.length) round("opening diameter", 2 * Math.min(...band.map((p) => p.r)), sides, "band");
  const ears = points(group, (o) => o.name === "ear right");
  if (ears.length) {
    val("ear width", Math.max(...ears.map((p) => p.z)) - Math.min(...ears.map((p) => p.z)), "ears");
    val("ear height", Math.max(...ears.map((p) => p.y)) - Math.min(...ears.map((p) => p.y)), "ears");
    val("ear depth", Math.max(...ears.map((p) => p.x)) - Rb, "ears");
  }
  // A rod's thickness comes from the ring of corners at its first end.
  const ringAt = (name) => {
    const m = group.getObjectByName(name); if (!m) return null;
    const p = m.geometry.attributes.position, n = m.geometry.userData.ringSides ?? thin;
    const v = [...Array(n).keys()].map((i) => new THREE.Vector3().fromBufferAttribute(p, i));
    const c = v.reduce((a, b) => a.clone().add(b), new THREE.Vector3()).multiplyScalar(1 / n);
    return 2 * Math.max(...v.map((q) => q.distanceTo(c)));
  };
  // The label margin is printed: measured from the label's printed edges, in mm up the wall
  if (model.labelMargin) val("label margin", model.labelMargin / 1000, "printed");
  const bail = group.getObjectByName("bail");
  if (bail) {
    round("bail wire", ringAt("bail"), thin, "bail");
    // The bail drop: from the ears' middle down to the wire's middle line, where it rests
    const e = points(group, (o) => o.name.startsWith("ear"));
    const earMid = (Math.max(...e.map((p) => p.y)) + Math.min(...e.map((p) => p.y))) / 2;
    const wire = points(group, (o) => o.name === "bail"), lowest = Math.min(...wire.map((p) => p.y));
    const r = (out["bail wire"].corners / 2000);
    if (!group.getObjectByName("grip")) val("bail drop", earMid - (lowest + r), "bail");
    else { const g = points(group, (o) => o.name === "grip"); val("bail drop", earMid - (Math.max(...g.map((p) => p.y)) + Math.min(...g.map((p) => p.y))) / 2, "grip"); }
  }
  if (group.getObjectByName("grip")) {
    const g = points(group, (o) => o.name === "grip");
    val("grip length", Math.max(...g.map((p) => p.x)) - Math.min(...g.map((p) => p.x)), "grip");
    round("grip diameter", ringAt("grip"), thin, "grip");
  }
  return out;
}

// Checks one corner of the ranges for parts that can't fit together.
export function fits(spec, sizes) {
  const { sizes: s } = resolve(spec.facts, null, sizes);
  const problems = [];
  const inside = s.diameter - 2 * s["seam width"], band = (inside - s["lid diameter"]) / 2;
  if (band <= 0) problems.push(`the lid (${s["lid diameter"].toFixed(1)} mm) is wider than the space inside the top seam (${inside.toFixed(1)} mm)`);
  if (s["opening diameter"] >= s["lid diameter"]) problems.push("the opening is as wide as the lid, so the lid has nothing to sit on");
  if (s["ear height"] > s.height - 2 * s["seam height"]) problems.push("the ears don't fit between the seams");
  if (s["grip length"] > s.diameter) problems.push(`the grip (${s["grip length"]} mm) is longer than the can is wide (${s.diameter} mm)`);
  const bailLow = s.height - s["seam height"] - s["ear height"] / 2 - s["bail drop"] - s["grip diameter"] / 2;
  if (bailLow < 0) problems.push("a bail lying down reaches below the can's bottom");
  if (s["grip diameter"] / 2 + s["bail drop"] > s.height) problems.push("the grip stands below the can");
  if (s["lid groove depth"] > s.height - s["seam height"] - s["lid below seam"]) problems.push("the lid's groove reaches past the bottom");
  return problems;
}

// Named parts (map part 3): the main shape is the body; the seams, band and ears are fixed details; the lid and bail loose parts;
// the grip its switch's name. The two ears are numbered from the front left.
const PART_OF = (n) => (n.startsWith("ear ") ? ["ears", n] : n);

export function build(spec, options) {
  const model = buildModel(spec, options);
  nameParts(model.group, PART_OF);
  return model;
}
