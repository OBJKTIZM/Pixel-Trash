// Probe: paint can. Builds both variants, both states and one damage from spec.json, and measures them back.
// Built only from the spec, the shared lists and the map's rules. Each "guess N" is explained in report.md.
import { THREE, mm, resolve, spin, finish, points, canvasTexture, nameParts, point, detailAt } from "../tools/probe.js";

export const damages = ["crushed from the side"];   // the one damage this probe builds
export const showcase = ["gallon", "quart"];

// Triangle steps, in the shared lists' order. Rule 1: the ears and bail are must-haves on the gallon, and the grip has its own sizes
// and stands out of the outline, so nothing small goes into the texture (the lid's groove already is). Rule 2: the can has no curves.
// Rule 3: the bail, grip and ears are already 6-sided. Rule 4: the opened inside is already one band and a floor. Rule 6: a small
// object has one side count, 12. Going up, the small round parts and the inside aren't in the rule's list.
export const ladder = {
  // step guess: the rolled top seam's flat top and inner drop (guess 3) are its rounded inner edge, so rule 5 makes them one bevel
  down: [{ rule: 5, what: "the top seam's flat top and inner drop become one bevel, from the seam's top edge to the band", set: { seamBevel: true } }],
  up: [{ rule: 1, what: "the lid's groove, printed as built, is modeled", set: { groove: "modeled" } }],
};

// Picks, switches and open choices. The standard run uses these; extra.mjs changes them for the other shots and counts.
export const options = {
  finish: "plated",          // guess 16: the first word of each pick is the default
  "paint left": "none",      // guess 16
  grip: true,                // guess 17: the spec gives switches no default; both are on, the costlier case
  drips: true,               // guess 17
  lid: "gone",               // guess 12: an opened can's lid is gone ("lies beside it or is gone"). Or "beside".
  bail: "front",             // guess 10: the bail lies against the front. Or "back".
  inside: "straight",        // guess 13: the inside wall drops from the opening's edge. Or "at the body".
  groove: "printed",         // guess 6: the lid's groove is printed. Or "modeled".
};

// Sizes for one variant, in mm (the range tests and the browser's sliders give mm, shares too), with any picks and switches given.
function sizesOf(spec, variant, picks, given = {}) {
  return resolve(spec.facts, variant, picks, given);
}

// Everything the spec doesn't give, worked out from what it does.
function layout(s) {
  const R = mm(s.diameter / 2), H = mm(s.height), sw = mm(s["seam width"]), sh = mm(s["seam height"]);
  const Rb = R - sw;                                   // the body's own radius, from the spec's Shape
  const rl = mm(s["lid diameter"] / 2), ro = mm(s["opening diameter"] / 2), lb = mm(s["lid below seam"]);
  const topY = H - lb;                                 // guess 4: the band lies level with the lid's top
  const earW = mm(s["ear width"]), earD = mm(s["ear depth"]), earH = earW * Math.sin(Math.PI / 3);   // guess 7: six-sided ear
  const earY = H - sh - earH / 2;                      // guess 8: the ear's top touches the top seam
  return { R, H, sw, sh, Rb, rl, ro, lb, topY, earW, earD, earH, earY };
}

function buildModel(spec, { variant, state = "sealed", damage = null, sizes: picks = {}, picks: chosen = {}, switches: flipped = {}, step = 0 }) {
  const { sizes: s, material, loose, fixed, switches, picks: words } = sizesOf(spec, variant, picks, { picks: chosen, switches: flipped });
  const detail = damage ? {} : detailAt(ladder, step);   // damaged builds stay as built
  const o = { ...options, ...words };   // picks given, in the spec's words, win over guess 16
  if (detail.groove) o.groove = detail.groove;            // step guess: the modeled groove is guess 6's other reading, 1.5 mm deep and 4 mm wide
  const named = [];   // every place the build had to know the variant by name
  const cls = spec.classes[variant]?.class ?? "small";
  const sides = spec.shared.classTable[cls].sides[0];     // 12, with diameters at the corners (shared lists)
  const thin = 6;                                         // guess 11: the bail wire and its grip are thin tubes
  if (damage) state = "opened";                           // the spec: crushed cans are opened
  const L = layout(s);
  const { R, H, sh, Rb, rl, ro, lb, topY } = L;
  // guess 19: crushed from the side squeezes the body's middle to 60% across X and bulges it 15% along Z. Seams hold their shape.
  const dent = (y) => Math.sin(Math.PI * THREE.MathUtils.clamp((y - sh) / (H - 2 * sh), 0, 1));
  const squeeze = (y) => 1 - 0.4 * dent(y), bulge = (y) => 1 + 0.15 * dent(y);
  const hasBail = loose.includes("bail"), hasEars = fixed.includes("ears"), hasLid = loose.includes("lid");
  const grip = o.grip && switches.includes("grip") && hasBail;   // the spec's "Goes together": the grip comes only with the bail
  const drips = o.drips && switches.includes("drips");
  const extra = damage ? 4 : 0;                           // guess 19: damage adds 4 body rings to bend

  // ---------- The can's walls, one section per face band so edges stay hard ----------
  const geos = [];
  const sec = (profile, uv, opts) => { const g = spin(profile, sides, uv, opts); geos.push(g); return g; };
  const strip = (v0, v1) => ({ rect: [0, v0, 1, v1] });

  sec([[0, 0], [R, 0]], { polar: UV.bottom });                              // guess 2: one flat disc at y = 0, out to the seam
  sec([[R, 0], [R, sh]], strip(0.452, 0.468));                              // bottom seam: ring 1 to ring 2
  sec([[R, sh], [Rb, sh]], strip(0.476, 0.486));                            // ring 3 is level with ring 2 (guess 1)
  const wall = [];
  for (let i = 0; i <= extra + 1; i++) wall.push([Rb, sh + ((H - 2 * sh) * i) / (extra + 1)]);
  sec(wall, strip(0.502, 0.998), { fractions: wall.map((_, i) => i / (extra + 1)) });   // ring 3 to ring 4: the label
  sec([[Rb, H - sh], [R, H - sh]], strip(0.436, 0.446));                    // ring 4 to ring 5
  sec([[R, H - sh], [R, H]], strip(0.418, 0.432));                          // ring 5 to ring 6
  if (detail.seamBevel) sec([[R, H], [Rb, topY]], strip(0.404, 0.412));     // a triangle step: one bevel, on the seam top's own spot
  else {
    sec([[R, H], [Rb, H]], strip(0.404, 0.412));                            // guess 3: the seam's top is as wide as the seam stands out
    sec([[Rb, H], [Rb, topY]], strip(0.390, 0.398));                        // guess 3: its inner face drops to the band
  }
  const inner = state === "opened" || !hasLid ? ro : rl;                    // guess 5: sealed, the band under the lid is left out
  sec([[Rb, topY], [inner, topY]], strip(0.356, 0.382));

  const floorY = o["paint left"] === "dried halfway up" ? H / 2 : sh;       // guess 14
  if (state === "opened") {
    if (o.inside === "at the body") {                                       // the other reading: a ledge under the band
      sec([[ro, topY], [ro, topY - mm(2)]], strip(0.346, 0.350));
      sec([[ro, topY - mm(2)], [Rb - mm(0.3), topY - mm(2)]], strip(0.336, 0.342));
      sec([[Rb - mm(0.3), topY - mm(2)], [Rb - mm(0.3), floorY]], strip(0.222, 0.330));
      sec([[Rb - mm(0.3), floorY], [0, floorY]], { polar: UV.floor });
    } else {
      // guess 19: the inside wall bends with the outside one, so damage rings go in both, at the same heights
      const inWall = [[ro, topY], ...wall.map((p) => p[1]).filter((y) => damage && y < H - sh - 1e-9 && y > floorY + 1e-9).reverse().map((y) => [ro, y]), [ro, floorY]];
      sec(inWall, strip(0.222, 0.346));
      sec([[ro, floorY], [0, floorY]], { polar: UV.floor });
    }
  }

  // ---------- Loose lid ----------
  const lidGeos = [], looseGeos = [];
  const lidFace = (r1, r2, y1, y2, into) => into.push(spin([[r1, y1], [r2, y2]], sides, { polar: [UV.lid[0], UV.lid[1], UV.lid[2] * (Math.max(r1, r2) / rl)] }));
  const lidTop = (into, y) => {
    if (o.groove === "modeled") {                       // guess 6, the other reading: a 1.5 mm deep groove, 4 mm wide, at the opening
      const g = mm(4), d = mm(1.5);
      lidFace(rl, ro, y, y, into); lidFace(ro, ro - g / 2, y, y - d, into); lidFace(ro - g / 2, ro - g, y - d, y, into); lidFace(ro - g, 0, y, y, into);
    } else lidFace(rl, 0, y, y, into);
  };
  if (state === "sealed" && hasLid) lidTop(lidGeos, topY);
  if (state === "opened" && hasLid && o.lid === "beside" && !damage) {      // guess 12: flat on the ground to the right, 3 mm thick
    const t = mm(3);
    lidTop(looseGeos, t);
    looseGeos.push(spin([[rl, 0], [rl, t]], sides, { rect: [0.82, 0.19, 0.99, 0.2] }));
    looseGeos.push(spin([[0, 0], [rl, 0]], sides, { polar: UV.under }));
  }

  // ---------- Ears and bail ----------
  const earGeos = [], bailGeos = [], gripGeos = [];
  if (hasEars) for (const side of [-1, 1]) earGeos.push(...ear(side, Rb - mm(3), Rb + L.earD, L.earY, L.earW / 2, UV.metal));   // guess 7
  let bailPath = null;
  if (hasBail) {
    const w = mm(s["bail wire"] / 2), gl = mm(s["grip length"] / 2), gr = mm(s["grip diameter"] / 2);
    const front = Rb + (grip ? gr : w);                 // guess 9: the middle rests on the body, on the grip if there is one
    const hug = Rb + w, drop = R;                       // guess 9: the bail is as deep as half the can's width
    const pivot = Rb + L.earD, f = o.bail === "back" ? -1 : 1;
    const at = (x, y, z) => new THREE.Vector3(x, y, z * f);
    const p60 = (side) => at(side * hug * Math.sin(Math.PI / 3), L.earY - drop * 0.5, hug * Math.cos(Math.PI / 3));
    bailPath = [at(-pivot, L.earY, 0), p60(-1), at(-gl, L.earY - drop, front), at(gl, L.earY - drop, front), p60(1), at(pivot, L.earY, 0)];
    if (damage) {                                       // guess 19: the bail isn't bent: its ends move in with the ears, its middle out with the bulge
      bailPath[0].x *= squeeze(L.earY); bailPath[5].x *= squeeze(L.earY);
      for (const p of bailPath) p.z *= bulge(p.y);
    }
    if (grip) {                                         // guess 9: the wire under the grip is left out
      bailGeos.push(tube(bailPath.slice(0, 3), w, thin, UV.wire), tube(bailPath.slice(3), w, thin, UV.wire));
      gripGeos.push(...[tube(bailPath.slice(2, 4), gr, thin, UV.grip), cap(bailPath[2], bailPath[3], gr, thin, UV.grip), cap(bailPath[3], bailPath[2], gr, thin, UV.grip)]);
    } else bailGeos.push(tube(bailPath, w, thin, UV.wire));
  }

  if (damage) for (const g of [...geos, ...earGeos]) {
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const y = p.getY(i); p.setX(i, p.getX(i) * squeeze(y)); p.setZ(i, p.getZ(i) * bulge(y)); }
  }

  // ---------- Texture and material ----------
  // guess 20: one material, one roughness and metalness for paper, paint and bare tin alike
  const texSize = spec.shared.classTable[cls].texture;
  const art = { s, L, o, drips, state, wallMM: s.height - 2 * s["seam height"], roundMM: Math.PI * (s.diameter - 2 * s["seam width"]) };
  const { texture, canvas } = canvasTexture(texSize, (ctx, n) => paint(ctx, n, art));
  const mat = new THREE.MeshStandardMaterial({ map: texture, metalness: 0.35, roughness: 0.45, name: material });
  const group = new THREE.Group();
  group.name = "paint can";
  // The spec's six rings, for outline editing (map part 6), each at its front point. The spec gives only their count;
  // the names follow the seams (a probe guess, in named-parts terms: see points.md).
  group.userData.points = [
    ["bottom seam bottom", [R, 0]], ["bottom seam top", [R, sh]], ["body bottom", [Rb, sh]],
    ["body top", [Rb, H - sh]], ["top seam bottom", [R, H - sh]], ["top seam top", [R, H]],
  ].map(([id, [rad, y]]) => point(id, "body", "ring", [0, y, rad]));
  const add = (name, list) => { if (!list.length) return; finish(list); group.add(Object.assign(new THREE.Mesh(mergeAll(list), mat), { name })); };
  add("body", geos); add("lid", lidGeos); add("ears", earGeos); add("bail", bailGeos); add("grip", gripGeos);
  if (looseGeos.length) { add("loose lid", looseGeos); group.getObjectByName("loose lid").position.set(R + rl + mm(15), 0, mm(20)); }
  return { group, canvas, texSize, named, sides, thin, material, sizes: s, state, L, frontUV: [0.5, 0.75], frontMesh: "body" };
}

// Where each part sits on the one texture (v = 0 at the bottom). The label has the top half; gaps keep colors apart.
const UV = {
  bottom: [0.1, 0.1, 0.095], floor: [0.31, 0.1, 0.095], lid: [0.52, 0.1, 0.095], under: [0.72, 0.1, 0.095],
  metal: [0.83, 0.13, 0.9, 0.18], wire: [0.92, 0.13, 0.99, 0.18], grip: [0.83, 0.02, 0.99, 0.11],
};

// ---------- Helpers ----------

// A six-sided ear on the left (-1) or right (+1): a disc of half width a, running out along x from x0 to x1.
function ear(side, x0, x1, y, a, uv) {
  const ring = [...Array(6).keys()].map((k) => [a * Math.cos((k * Math.PI) / 3), a * Math.sin((k * Math.PI) / 3)]);   // [z, dy]
  const make = (pos, uvs, idx) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
    g.setIndex(idx);
    return g;
  };
  const [u0, v0, u1, v1] = uv, tuv = (z, dy) => [u0 + (u1 - u0) * (0.5 + z / (2 * a)), v0 + (v1 - v0) * (0.5 + dy / (2 * a))];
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

// The flat end of a rod at `end`, facing away from `other`.
function cap(end, other, r, sides, [u0, v0, u1, v1]) {
  const t = end.clone().sub(other).normalize();
  const a = new THREE.Vector3(0, 1, 0); a.addScaledVector(t, -a.dot(t)).normalize();
  const b = t.clone().cross(a), pos = [], uvs = [], idx = [];
  for (let j = 0; j < sides; j++) {
    const k = (j / sides) * Math.PI * 2, q = end.clone().addScaledVector(a, r * Math.cos(k)).addScaledVector(b, r * Math.sin(k));
    pos.push(q.x, q.y, q.z); uvs.push(u0 + (u1 - u0) * (0.5 + 0.5 * Math.cos(k)), v0 + (v1 - v0) * (0.5 + 0.5 * Math.sin(k)));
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

// guess 15 and 18: tints, label art and drips are placeholders. Brand letters 25 mm tall (the map's rule for reading at 2 m).
function paint(ctx, n, { L, o, drips, state, wallMM, roundMM }) {
  const tint = { "label background": "#d8a421", paint: "#2b7a8c" };
  const tin = "#c3c6c8", band = "#a9acae", insideTin = "#8e9092";
  const box = (u0, v0, u1, v1, c) => { ctx.fillStyle = c; ctx.fillRect(u0 * n, v0 * n, (u1 - u0) * n, (v1 - v0) * n); };
  const disc = ([u, v, r], c, k = 1) => { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(u * n, v * n, r * k * n + (k === 1 ? 3 : 0), 0, 7); ctx.fill(); };
  const ring = ([u, v, r], k, c, w) => { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath(); ctx.arc(u * n, v * n, r * k * n, 0, 7); ctx.stroke(); };

  box(0, 0, 1, 1, tin);
  box(0, 0.354, 1, 0.384, band);                                   // the flat band round the lid
  box(0, 0.388, 1, 0.400, band);
  box(0, 0.22, 1, 0.348, insideTin);                               // inside wall
  disc(UV.floor, o["paint left"] === "none" ? insideTin : tint.paint);
  if (o["paint left"] === "dried halfway up") box(0, 0.332, 1, 0.346, tint.paint);
  disc(UV.bottom, "#aeb1b3");
  for (const d of [UV.lid, UV.under]) {
    disc(d, tin);
    ring(d, L.ro / L.rl, "#6f7274", 5);                            // guess 6: the groove, at the opening's width
    ring(d, 0.985, "#808385", 2);                                  // the lid's edge
  }
  if (state === "opened" && o["paint left"] !== "none") disc(UV.under, tint.paint, 0.8);

  // The label: paper on a plated can, print on a painted one. Both cover the wall between the seams (guess 15).
  box(0, 0.5, 1, 1, tint["label background"]);
  const vpx = (0.496 * n) / wallMM, upx = n / roundMM;             // pixels per mm up the can and round it
  const text = (t, u, v, tall, color) => {
    ctx.save(); ctx.translate(u * n, v * n); ctx.scale(upx / vpx, -1);
    ctx.font = `700 ${Math.round(tall * vpx * 1.35)}px sans-serif`; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillStyle = color; ctx.fillText(t, 0, 0); ctx.restore();
  };
  box(0, 0.56, 1, 0.575, "#f3eee0"); box(0, 0.925, 1, 0.94, "#f3eee0");
  text("PROBE", 0.5, 0.84, 25, "#23201b");
  text("PAINT", 0.5, 0.65, 16, "#f3eee0");

  box(0.82, 0.12, 0.99, 0.185, "#8b8e91");                          // ears
  box(0.915, 0.12, 0.995, 0.185, "#6e7174");                        // bail wire
  box(0.82, 0.01, 0.995, 0.115, "#7a4a28");                         // grip: guess 18, wood brown
  box(0.82, 0.187, 0.995, 0.203, band);                             // loose lid's edge

  if (drips) {   // guess 18: runs from the top seam down the body, wider at the foot, mostly on the front
    const runs = [[0.385, 0.34, 10], [0.41, 0.17, 6], [0.58, 0.26, 8], [0.665, 0.45, 12], [0.12, 0.2, 9], [0.86, 0.12, 14]];
    ctx.fillStyle = tint.paint;
    for (const [u, len, w] of runs) {
      const y = 0.998 - len * 0.496;
      ctx.fillRect(u * n - w / 2, y * n, w, (0.998 - y) * n);
      ctx.beginPath(); ctx.ellipse(u * n, y * n, w * 0.65, w * 0.9, 0, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.ellipse(u * n, 0.998 * n, w * 2, 6, 0, 0, 7); ctx.fill();
      ctx.fillRect(u * n - w, 0.356 * n, w * 2, 0.08 * n);          // and over the seam and band above it
    }
  }
}

// ---------- Measuring ----------

// Measures the sizes the spec names, from the mesh alone. Round parts both at the corners and across the flats.
export function measure(model) {
  const { group, sides, thin, state } = model;
  const P = points(group, (o) => o.name === "body");
  const H = Math.max(...P.map((p) => p.y)), R = Math.max(...P.map((p) => p.r));
  const out = {};
  const round = (name, diameter, n, part) => (out[name] = { corners: diameter * 1000, flats: diameter * Math.cos(Math.PI / n) * 1000, part });
  const val = (name, v, part) => (out[name] = { value: v * 1000, part });
  round("diameter", 2 * R, sides, "body");
  val("height", H, "body");
  const lower = P.filter((p) => p.y < H / 2);
  const Rb = Math.max(...lower.filter((p) => p.r < R - 1e-5).map((p) => p.r));
  val("seam width", R - Rb, "body");
  const outer = (list) => list.filter((p) => p.r > R - 1e-5).map((p) => p.y);
  val("seam height", H - Math.min(...outer(P.filter((p) => p.y > H / 2))), "body");
  const lid = group.getObjectByName("lid") ? points(group, (o) => o.name === "lid") : null;
  const bandY = Math.max(...P.filter((p) => p.r < Rb - 1e-5 && p.y > H / 2).map((p) => p.y));
  const band = P.filter((p) => Math.abs(p.y - bandY) < 1e-6);
  if (lid) { round("lid diameter", 2 * Math.max(...lid.map((p) => p.r)), sides, "lid"); val("lid below seam", H - Math.max(...lid.map((p) => p.y)), "lid"); }
  else val("lid below seam", H - bandY, "band");
  if (state === "opened") round("opening diameter", 2 * Math.min(...band.filter((p) => p.r > 1e-5).map((p) => p.r)), sides, "band");
  if (group.getObjectByName("ears")) {
    const e = points(group, (o) => o.name === "ears").filter((p) => p.x > 0);
    val("ear width", Math.max(...e.map((p) => p.z)) - Math.min(...e.map((p) => p.z)), "ears");
    val("ear depth", Math.max(...e.map((p) => p.x)) - Rb, "ears");
  }
  // A rod's thickness comes from the ring of corners at its first end.
  const ringAt = (name) => {
    const m = group.getObjectByName(name); if (!m) return null;
    const p = m.geometry.attributes.position, v = [...Array(thin).keys()].map((i) => new THREE.Vector3().fromBufferAttribute(p, i));
    const c = v.reduce((a, b) => a.add(b), new THREE.Vector3()).multiplyScalar(1 / thin);
    return 2 * Math.max(...[...Array(thin).keys()].map((i) => new THREE.Vector3().fromBufferAttribute(p, i).distanceTo(c)));
  };
  if (group.getObjectByName("bail")) round("bail wire", ringAt("bail"), thin, "bail");
  if (group.getObjectByName("grip")) {
    const g = points(group, (o) => o.name === "grip");
    val("grip length", Math.max(...g.map((p) => p.x)) - Math.min(...g.map((p) => p.x)), "grip");
    round("grip diameter", ringAt("grip"), thin, "grip");
  }
  return out;
}

// Checks one corner of the ranges for parts that can't fit together.
export function fits(spec, picks) {
  const { sizes: s } = sizesOf(spec, null, picks);
  const problems = [];
  const inside = s.diameter - 2 * s["seam width"], band = (inside - s["lid diameter"]) / 2;
  if (band <= 0) problems.push(`the lid (${s["lid diameter"].toFixed(1)} mm) is wider than the space inside the top seam (${inside.toFixed(1)} mm)`);
  const earH = s["ear width"] * Math.sin(Math.PI / 3);
  if (earH > s.height - 2 * s["seam height"]) problems.push("the ears don't fit between the seams");
  if (s["grip length"] > s.diameter) problems.push(`the grip (${s["grip length"]} mm) is longer than the can is wide (${s.diameter} mm)`);
  const bailLow = s.height - s["seam height"] - earH / 2 - s.diameter / 2 - s["grip diameter"] / 2;
  if (bailLow < 0) problems.push("a bail lying down reaches below the can's bottom");
  return problems;
}

// Named parts: the body, the lid (pressed in, or lying loose), the ears, the bail and the grip (its switch's name).
const PART_OF = (n) => (n === "loose lid" ? "lid" : n);

export function build(spec, options) {
  const model = buildModel(spec, options);
  nameParts(model.group, PART_OF);
  return model;
}
