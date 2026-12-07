// Shared code for probes: sizes from a spec, a spun-profile builder, the rule checks and drawing.
// Every object's build.js uses this. Nothing here knows any object.
import * as THREE from "../../site/vendor/three-0.187.0/three.module.js";
import { RoomEnvironment } from "../../site/vendor/three-0.187.0/addons/environments/RoomEnvironment.js";
export { THREE };

const MM = 0.001;
export const mm = (v) => v * MM;

// ---------- Sizes ----------

// One variant, worked out from the object and the variant's own block, with any sizes given on top (format 3: a variant can change anything).
// Sizes in mm: the object's anchors, the variant's numbers and {anchor} sizes, then the sizes given (a slider, a range test), then ratios.
// A size given replaces any share it had; shares of it follow it.
// `given` holds choices from outside, such as the library browser's Shape panel: {picks: {name: option}, switches: {name: true or false}}.

// A pick's options, in the spec's words: "rounded or long and sloped" gives ["rounded", "long and sloped"].
export const optionsOf = (facts, name) => String(facts.picks?.[name] ?? "").split(/,\s*(?:or\s+)?|\s+or\s+/).map((o) => o.trim()).filter(Boolean);
// A variant's {ratio} without "of" keeps the object's "of". Parts, details and switches are names (the phrase before its first comma),
// with the variant's additions and its "without" taken away. Plain words a variant sets, like a shoulder, are its picks.
const NOT_SIZES = new Set(["era", "material", "without", "loose parts", "fixed details", "switches", "each variant"]);
// The options a variant offers for a pick (template, Variants): a variant that fixes the pick offers only its own choice, and a
// choice it drops with `without` isn't offered.
export function optionsFor(facts, variant, name) {
  const own = (variant && facts.variants?.[variant]) || {};
  if (typeof own[name] === "string") return [own[name]];
  const without = new Set((Array.isArray(own.without) ? own.without : []).map((p) => String(p).split(",")[0].trim()));
  return optionsOf(facts, name).filter((o) => !without.has(o));
}
export function resolve(facts, variant, picks = {}, given = {}) {
  const base = facts.shape.sizes, own = (variant && facts.variants?.[variant]) || {};
  const defs = { ...base }, chosen = {};
  for (const [k, v] of Object.entries(own)) {
    if (NOT_SIZES.has(k)) continue;
    if (typeof v === "number") defs[k] = { ...(base[k] || {}), anchor: v, ratio: undefined };
    else if (v && typeof v === "object" && !Array.isArray(v) && ("anchor" in v || "ratio" in v)) defs[k] = "ratio" in v ? { of: base[k]?.of, ...v, anchor: undefined } : { ...v };
    else if (typeof v === "string") chosen[k] = v;
  }
  const sizes = {};
  for (const [k, d] of Object.entries(defs)) if (d.anchor != null && d.ratio == null) sizes[k] = d.anchor;
  Object.assign(sizes, picks);
  for (let pass = 0; pass < 6; pass++)   // a ratio may be of another ratio
    for (const [k, d] of Object.entries(defs)) if (d.ratio != null && !(k in picks) && sizes[d.of] != null) sizes[k] = d.ratio * sizes[d.of];
  const names = (list) => (Array.isArray(list) ? list : []).map((p) => String(p).split(",")[0].trim());
  const without = new Set(names(own.without));
  const merged = (key, objectList) => [...names(objectList), ...names(own[key])].filter((n) => !without.has(n));
  // Switches given: false takes one off, true puts one on. Picks given replace the variant's. Both name things as the spec does.
  const switches = merged("switches", facts.switches).filter((n) => given.switches?.[n] !== false);
  for (const [n, on] of Object.entries(given.switches || {})) if (on && !switches.includes(n) && !without.has(n)) switches.push(n);   // never one the variant drops
  return {
    sizes,
    material: own.material ?? facts.tags.material,
    era: own.era ?? facts.tags.era,
    loose: merged("loose parts", facts.shape["loose parts"]),
    fixed: merged("fixed details", facts.shape["fixed details"]),
    switches,
    states: own["each variant"] ?? facts["each variant"] ?? ["whole"],
    // A pick given replaces the variant's default, but never a pick the variant fixes or a choice it doesn't offer.
    picks: { ...chosen, ...Object.fromEntries(Object.entries(given.picks || {}).filter(([n, o]) => !(n in chosen && n in (facts.picks || {})) && (!(n in (facts.picks || {})) || optionsFor(facts, variant, n).includes(o)))) },
    fixedPicks: Object.keys(chosen).filter((n) => n in (facts.picks || {})),
    defs,
  };
}

// A size's range, with ends that name other sizes worked out. Null when the spec gives no range.
// A share's range is in shares too ({ratio: 1.13, range: [1.0, 1.2], of: diameter}), so its ends are times its parent.
// `def` is the size as a variant has it (resolve's `defs`): a variant's own share brings its own range and parent, and a share
// the variant changes without a range has none. Left out, the object's size is used.
export function rangeOf(facts, name, sizes, def = facts.shape.sizes[name]) {
  const d = def, r = d?.range;
  if (!r) return null;
  const share = d.ratio != null && d.of != null ? sizes[d.of] : 1;
  return r.map((e) => (typeof e === "number" ? e * share : sizes[e]));
}

// ---------- Building ----------

// A spun profile. `profile` is a list of [radius, height] in metres, walked so the face is on the left of the walk
// (up the outside wall, inward across a top, outward across a bottom). Each section is one smoothing group.
// `uv` maps it: {rect: [u0, v0, u1, v1]} wraps it round (u = 0.5 faces +Z), {polar: [cu, cv, radius]} lays it flat.
// `fractions` gives each ring's place along the rect (0 to 1), so a cut-short profile keeps the whole one's UVs.
export function spin(profile, sides, uv, { fractions } = {}) {
  const pos = [], uvs = [], idx = [];
  const len = [0];
  for (let i = 1; i < profile.length; i++) len.push(len[i - 1] + Math.hypot(profile[i][0] - profile[i - 1][0], profile[i][1] - profile[i - 1][1]));
  const total = len.at(-1) || 1, rMax = Math.max(...profile.map((p) => p[0])) || 1;
  for (let i = 0; i < profile.length; i++) {
    const [r, y] = profile[i];
    for (let j = 0; j <= sides; j++) {
      const u = j / sides, a = (u - 0.5) * Math.PI * 2;
      pos.push(r * Math.sin(a), y, r * Math.cos(a));
      if (uv.rect) { const [u0, v0, u1, v1] = uv.rect; uvs.push(u0 + (u1 - u0) * u, v0 + (v1 - v0) * (fractions ? fractions[i] : len[i] / total)); }
      else { const [cu, cv, rad] = uv.polar; uvs.push(cu + Math.sin(a) * rad * (r / rMax), cv + Math.cos(a) * rad * (r / rMax)); }
    }
  }
  const at = (i, j) => i * (sides + 1) + j;
  for (let i = 0; i < profile.length - 1; i++) for (let j = 0; j < sides; j++) {
    const a = at(i, j), b = at(i, j + 1), c = at(i + 1, j), d = at(i + 1, j + 1);
    if (profile[i][0] > 1e-9) idx.push(a, b, c);      // skip the empty triangle where a ring shrinks to the axis
    if (profile[i + 1][0] > 1e-9) idx.push(b, d, c);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  g.setIndex(idx);
  g.userData.seam = sides + 1;   // columns per ring, so normals can be welded across the seam
  return g;
}

// Each ring's place along a profile, 0 to 1, by length.
export function along(profile) {
  const len = [0];
  for (let i = 1; i < profile.length; i++) len.push(len[i - 1] + Math.hypot(profile[i][0] - profile[i - 1][0], profile[i][1] - profile[i - 1][1]));
  return len.map((l) => l / (len.at(-1) || 1));
}

// A flat polygon (a list of [x, z] in metres, counterclockwise with x to the right and z up) at height y, facing up or down,
// with optional walls down to `depth` below it. UVs fill the rect [u0, v0, u1, v1].
export function flat(points, y, uvRect, { down = false, walls = 0 } = {}) {
  const pos = [], uvs = [], idx = [];
  const xs = points.map((p) => p[0]), zs = points.map((p) => p[1]);
  const [x0, x1, z0, z1] = [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)];
  const [u0, v0, u1, v1] = uvRect, n = points.length;
  for (const [x, z] of points) { pos.push(x, y, z); uvs.push(u0 + (u1 - u0) * (x - x0) / (x1 - x0 || 1), v0 + (v1 - v0) * (z1 - z) / (z1 - z0 || 1)); }
  for (let i = 1; i < n - 1; i++) down ? idx.push(0, i, i + 1) : idx.push(0, i + 1, i);
  if (walls) {   // a recess: walls from the rim at y + walls down to the floor at y, facing inward
    const top = pos.length / 3;
    for (const [x, z] of points) { pos.push(x, y + walls, z); uvs.push(u0, v1); }
    const bottom = pos.length / 3;
    for (const [x, z] of points) { pos.push(x, y, z); uvs.push(u0, v0); }
    for (let i = 0; i < n; i++) { const k = (i + 1) % n; idx.push(top + i, bottom + i, top + k, top + k, bottom + i, bottom + k); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  g.setIndex(idx);
  return g;
}

// Normals: smooth inside each section, hard between sections. Sections that share a `userData.smooth` name are
// smoothed across their joins too, and every section is welded across its own seam.
export function finish(geometries) {
  const groups = new Map();
  geometries.forEach((g, i) => { g.computeVertexNormals(); const k = g.userData.smooth ?? `own-${i}`; groups.set(k, [...(groups.get(k) || []), g]); });
  const key = (p, i) => `${Math.round(p.getX(i) * 1e6)},${Math.round(p.getY(i) * 1e6)},${Math.round(p.getZ(i) * 1e6)}`;
  for (const list of groups.values()) {
    const sum = new Map();
    for (const g of list) { const p = g.attributes.position, n = g.attributes.normal; for (let i = 0; i < p.count; i++) { const k = key(p, i), v = sum.get(k) || [0, 0, 0]; v[0] += n.getX(i); v[1] += n.getY(i); v[2] += n.getZ(i); sum.set(k, v); } }
    for (const g of list) { const p = g.attributes.position, n = g.attributes.normal; for (let i = 0; i < p.count; i++) { const v = new THREE.Vector3(...sum.get(key(p, i))).normalize(); n.setXYZ(i, v.x, v.y, v.z); } }
  }
  return geometries;
}

// Named parts (builder notes, "Naming and markers"; proposed 2026-12-05): every piece carries the name its spec uses. `partOf(meshName, mesh)` gives a
// mesh's part: a name, or [name, key] for a piece that repeats, where meshes with the same key are one piece. Repeats are
// numbered from the front left: front (+Z) first, then left (-X) to right. Meshes aren't moved, so hinges and measuring keep
// working: each mesh gets userData.part, and the group lists every part in userData.parts.
export function nameParts(group, partOf) {
  group.updateMatrixWorld(true);
  const meshes = [];
  group.traverse((o) => { if (o.isMesh || o.userData.marker) meshes.push(o); });   // a marker is a piece moved into the texture
  const pieces = new Map();
  for (const m of meshes) {
    const p = partOf(m.name, m) ?? m.name, [base, key] = Array.isArray(p) ? p : [p, null];
    const k = key == null ? base : `${base}\u0000${key}`;
    if (!pieces.has(k)) pieces.set(k, { base, key, name: base, meshes: [] });
    pieces.get(k).meshes.push(m);
  }
  const repeats = new Map();
  for (const v of pieces.values()) if (v.key != null) repeats.set(v.base, [...(repeats.get(v.base) || []), v]);
  for (const list of repeats.values()) {
    for (const v of list) { const b = new THREE.Box3(); v.meshes.forEach((m) => (m.isMesh ? b.expandByObject(m) : b.expandByPoint(m.getWorldPosition(new THREE.Vector3())))); v.at = b.getCenter(new THREE.Vector3()); }
    list.sort((a, b) => (Math.abs(a.at.z - b.at.z) > 0.01 ? b.at.z - a.at.z : a.at.x - b.at.x));
    if (list.length > 1) list.forEach((v, i) => (v.name = `${v.base} ${i + 1}`));
  }
  for (const v of pieces.values()) v.meshes.forEach((m) => (m.userData.part = v.name));
  group.userData.parts = [...pieces.values()].map((v) => v.name);
  return group;
}

// ---------- Triangle steps (builder notes, "Triangle steps") ----------

// A build's `ladder` lists the steps it can take, in the shared lists' order: `down` from the model as built, each step applied
// on top of the ones before it, and `up` the same way. A step is { rule, what, set }: `rule` is the shared lists' number on the
// way down (1 small parts into the texture, 2 smoothing rings, 3 small round parts' sides, 4 insides, 5 rounded edges, 6 the main
// round parts' sides), `what` says it in words, and `set` holds the build's own settings for it. build(spec, { step }) builds at a
// step: 0 is the model as the probe builds it, -1 the first step down, +1 the first step up.
// `skip` lists the up steps passed over (1 for the first up step): going up, a step that would pass the top of the range is
// skipped, and the smaller steps after it are still tried (shared lists, agreed 2026-12-06). `triangleSteps` works it out.
export function detailAt(ladder, step = 0, skip = []) {
  const list = step < 0 ? ladder?.down || [] : ladder?.up || [];
  const detail = {};
  for (let i = 0; i < Math.min(Math.abs(step), list.length); i++) if (step < 0 || !skip.includes(i + 1)) Object.assign(detail, list[i].set);
  return detail;
}

// A curve made smoother: the ring each side of its middle, on the curve through its three rings (going up, rule 2 backwards).
// Gives [lower, quarter, middle, three quarters, upper], each [radius, height].
export function smoother(lo, mid, hi) {
  const c = mid.map((v, i) => 2 * v - (lo[i] + hi[i]) / 2);   // the control point of the curve that passes through the middle
  const at = (t) => lo.map((v, i) => (1 - t) ** 2 * v + 2 * t * (1 - t) * c[i] + t * t * hi[i]);
  return [lo, at(0.25), mid, at(0.75), hi];
}

// A piece moved into the texture keeps an empty marker with its name, where it was, so a click still finds it. It is printed over
// the part it sits on (builder notes, triangle steps rule 1, agreed 2026-12-06): `on` names that part as the spec does, like "body",
// so the browser can light it.
export function marker(name, at, on) {
  const o = new THREE.Object3D();
  o.name = name; o.userData.marker = true; o.userData.on = on; o.position.set(...at);
  return o;
}

// Every step a build offers, lowest first, with its triangle count (closures apart):
// [{ step, skip, rule, what, triangles, inRange, under, over, skipped, changes }]. Build one with `{ step, skip }`.
// `range` is the object's triangle range. Going up, a step that would pass its top is `skipped`: it is left out of every
// step after it, which is listed in that step's `skip`, and the smaller steps after it are still tried (shared lists, agreed
// 2026-12-06). `changes` is false for a step that does nothing on this variant, like a shoulder's smoothing on a can with no
// shoulder. A slider offers the steps that change something and aren't over the top; under the range is allowed, marked under.
export function triangleSteps(build, spec, ladder, options = {}, [lo, hi] = [0, Infinity]) {
  const count = (step, skip) => objectTriangles(build(spec, { ...options, step, skip }).group);
  const entry = (k, s, skip, triangles) => ({ step: k, skip, rule: s?.rule ?? null, what: s?.what ?? "as built", triangles, inRange: triangles >= lo && triangles <= hi, under: triangles < lo, over: triangles > hi });
  const down = [];
  for (let k = -(ladder?.down?.length || 0); k < 0; k++) down.push(entry(k, ladder.down[-k - 1], [], count(k, [])));
  const base = entry(0, null, [], count(0, []));
  const up = [], skip = [];
  let last = base.triangles;
  for (let k = 1; k <= (ladder?.up?.length || 0); k++) {
    const e = entry(k, ladder.up[k - 1], [...skip], count(k, skip));
    // A step that would pass the top is skipped, unless it changes nothing: then it passes nothing.
    if (e.over && e.triangles !== last) { e.skipped = true; e.changes = true; skip.push(k); }
    else { e.changes = e.triangles !== last; last = e.triangles; }
    up.push(e);
  }
  down.forEach((x, i) => (x.changes = x.triangles !== (down[i + 1] ?? base).triangles));
  base.changes = true;
  return [...down, base, ...up];
}

// The step whose count is nearest a triangle target; the lower one on a tie. The slider starts at the model as built (step 0) and
// may go under the range, marked under, but never over its top (shared lists, agreed 2026-12-06): so any step that changes
// something and isn't over.
export function stepFor(steps, target) {
  const ok = steps.filter((s) => !s.over && s.changes);
  return (ok.length ? ok : steps).reduce((a, b) => (Math.abs(b.triangles - target) < Math.abs(a.triangles - target) ? b : a)).step;
}

// ---------- Checking ----------

// ---------- Outline points (map part 6) ----------

// A point a drag may move, for group.userData.points: a spun profile's ring (its front point, on +Z), a tube frame's bend
// or end, or a panel box's row line (its middle, on the front face). `at` is in metres; `mesh` is the probe's mesh it sits on.
// A curve's middle ring adds `curve`: { out, up } from 0 to 1, out from a straight line (0) to the wide end's radius (1), up from
// the lower ring (0) to the upper (1), as the spun profile recipe's step 2 allows. A build takes the same as `curves: {id: {out, up}}`.
export const point = (id, mesh, kind, at, extra = {}) => ({ id, mesh, kind, at: at.map((v) => +v.toFixed(7)), ...extra });

// A curve's middle ring between its two neighbors [radius, height], placed by { out, up } as `point` describes. Gives [radius, height].
export function curveMiddle([r0, y0], [r1, y1], { out, up }) {
  up = Math.min(Math.max(up, 0.05), 0.95); out = Math.min(Math.max(out, 0), 1);
  const line = r0 + (r1 - r0) * up;
  return [line + (Math.max(r0, r1) - line) * out, y0 + (y1 - y0) * up];
}
// The { out, up } of a ring at [radius, height] between the same neighbors: how a build gives its own guess as a setting.
export function curveOf([r0, y0], [r1, y1], [r, y]) {
  const up = (y - y0) / (y1 - y0), line = r0 + (r1 - r0) * up, wide = Math.max(r0, r1);
  return { out: +(wide - line > 1e-12 ? (r - line) / (wide - line) : 0).toFixed(3), up: +up.toFixed(3) };
}
// How far out a drag takes a curve's middle ring: about 0.8 (spun profile recipe, step 2, agreed 2026-12-06). All the way out
// makes a corner, not a round. A spec's or build's own curve further out is kept, and is then the limit.
export const CURVE_OUT = 0.8;
// A curve's middle ring from a drag's setting, or the build's own place when there is none. Gives { at: [radius, height],
// curve: { out, up, max } }, `curve` ready for the point, `max` the furthest out a drag may go.
export function curveAt(lo, hi, given, ownAt) {
  const own = curveOf(lo, hi, ownAt), max = Math.max(CURVE_OUT, own.out);
  if (!given) return { at: ownAt, curve: { ...own, max } };
  const set = { out: Math.min(Math.max(given.out, 0), max), up: given.up };
  const at = curveMiddle(lo, hi, set);
  return { at, curve: { ...curveOf(lo, hi, at), max } };
}

// A tube's path as points: its two ends, unless it is a closed loop, and each bend, where the path turns by more than a degree.
// `path` is a list of [x, y, z] or vectors, in metres. Ids are "<id> end 1", "<id> bend 1" and so on, along the path.
export function pathPoints(id, mesh, path, { closed = false } = {}) {
  const p = path.map((v) => (Array.isArray(v) ? v : [v.x, v.y, v.z])), n = p.length, out = [];
  const dir = (a, b) => { const d = b.map((v, i) => v - a[i]), l = Math.hypot(...d) || 1; return d.map((v) => v / l); };
  let k = 0;
  for (let i = 0; i < n; i++) {
    if (!closed && (i === 0 || i === n - 1)) { out.push(point(`${id} end ${i ? 2 : 1}`, mesh, "end", p[i])); continue; }
    const u = dir(p[(i - 1 + n) % n], p[i]), v = dir(p[i], p[(i + 1) % n]);
    if (u.reduce((s, x, j) => s + x * v[j], 0) < Math.cos(Math.PI / 180)) out.push(point(`${id} bend ${++k}`, mesh, "bend", p[i]));
  }
  return out;
}

// Which size moves each point. Every size the variant has is passed in, so shares no longer follow their parents; then each
// size alone is nudged by a tenth of a mm and the model rebuilt. `move` is how far the point goes, in mm per mm of the size.
// A size with a range can be dragged within it; one with none (`range: null`) only follows `of`, its parent, or is fixed.
// Also returns `same` (the build gives the same points with every size passed in) and `lost` (ids a nudge loses).
const STEP = 0.1;
export function pointSizes(build, spec, options = {}) {
  const facts = spec.facts, given = options.sizes || {};
  const r = resolve(facts, options.variant, given, { picks: options.picks, switches: options.switches });
  const all = { ...r.sizes };
  const make = (sizes) => { try { return build(spec, { ...options, sizes }); } catch { return null; } };
  const byId = (m) => new Map((m?.group.userData.points || []).map((p) => [p.id, p]));
  const first = make(all), base = byId(first), plain = byId(make(given));
  const same = base.size === plain.size && [...base].every(([id, p]) => plain.get(id)?.at.every((v, i) => Math.abs(v - p.at[i]) < 1e-6));
  const out = [...base.values()].map((p) => ({ ...p, part: first.group.getObjectByName(p.mesh)?.userData.part ?? null, sizes: [] }));
  const lost = new Set();
  for (const name of Object.keys(all)) {
    const def = r.defs[name] || {}, range = rangeOf(facts, name, all, def);   // the variant's own share and range
    const step = range && all[name] + STEP > range[1] ? -STEP : STEP;
    const moved = byId(make({ ...all, [name]: all[name] + step }));
    if (!moved.size) continue;
    for (const p of out) {
      const q = moved.get(p.id);
      if (!q) { lost.add(p.id); continue; }
      const move = q.at.map((v, i) => +(((v - p.at[i]) * 1000) / step).toFixed(3));
      if (move.some((v) => Math.abs(v) > 1e-3)) p.sizes.push({ size: name, move, range: range && range.map((v) => +v.toFixed(2)), ...(def.ratio != null ? { of: def.of } : {}) });
    }
  }
  for (const p of out) p.sizes.sort((a, b) => Math.hypot(...b.move) - Math.hypot(...a.move));   // the size that moves it most first
  return { points: out, same, lost: [...lost] };
}

export function triangles(group, only = () => true) {
  let t = 0;
  group.traverse((o) => { if (o.isMesh && only(o)) t += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; });
  return t;
}

// The shared lists: a closure (a cap, cork, foil or wax) counts its triangles apart from its object's, up to a tiny object's top.
// A build marks a closure's meshes with userData.closure.
export const closureTriangles = (group) => triangles(group, (o) => o.userData.closure);
export const objectTriangles = (group) => triangles(group, (o) => !o.userData.closure);

export function materials(group) {
  const set = new Set();
  group.traverse((o) => { if (o.isMesh) [].concat(o.material).forEach((m) => set.add(m)); });
  return [...set];
}

export function box(group) { group.updateMatrixWorld(true); return new THREE.Box3().setFromObject(group); }

// The box the pivot is centred on (map part 3, "At rest"). An object that overhangs its feet, like a chair's back, sets
// group.userData.pivot = "ground": its pivot is the middle of what touches the ground, the points within 2 mm of its lowest.
export function pivotBox(group) {
  const b = box(group);
  if (group.userData.pivot !== "ground") return b;
  const low = points(group).filter((q) => q.y < b.min.y + 0.002);
  const g = new THREE.Box3();
  for (const q of low) g.expandByPoint(new THREE.Vector3(q.x, q.y, q.z));
  return g;
}

// Every vertex in world space, with the name of the mesh it belongs to.
export function points(group, only) {
  const out = [];
  group.updateMatrixWorld(true);
  group.traverse((o) => {
    if (!o.isMesh || (only && !only(o))) return;
    const p = o.geometry.attributes.position, v = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld); out.push({ x: v.x, y: v.y, z: v.z, r: Math.hypot(v.x, v.z), part: o.name }); }
  });
  return out;
}

// Which texels the model's faces cover, at n by n. Two models keep the same texture layout when these match.
export function uvMask(group, n = 128) {
  const mask = new Uint8Array(n * n);
  group.traverse((o) => {
    if (!o.isMesh) return;
    const uv = o.geometry.attributes.uv, idx = o.geometry.index;
    const tri = idx ? idx.array : [...Array(uv.count).keys()];
    for (let t = 0; t < tri.length; t += 3) {
      const p = [0, 1, 2].map((k) => [uv.getX(tri[t + k]) * n, uv.getY(tri[t + k]) * n]);
      const [x0, x1] = [Math.floor(Math.min(...p.map((q) => q[0]))), Math.ceil(Math.max(...p.map((q) => q[0])))];
      const [y0, y1] = [Math.floor(Math.min(...p.map((q) => q[1]))), Math.ceil(Math.max(...p.map((q) => q[1])))];
      const area = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
      const whole = area(p[0], p[1], p[2]);
      if (Math.abs(whole) < 1e-9) continue;
      for (let y = Math.max(0, y0); y < Math.min(n, y1); y++) for (let x = Math.max(0, x0); x < Math.min(n, x1); x++) {
        const c = [x + 0.5, y + 0.5];
        const w = [area(p[1], p[2], c), area(p[2], p[0], c), area(p[0], p[1], c)].map((a) => a / whole);
        if (w.every((k) => k >= -1e-6)) mask[y * n + x] = 1;
      }
    }
  });
  return mask;
}

// `spot` is the kept spot for broken edges ([u0, v0, u1, v1]): the map lets damage use it, so texels there count apart.
export function maskDiff(a, b, spot = null, n = Math.sqrt(a.length)) {
  let onlyA = 0, onlyB = 0, both = 0, inSpot = 0;
  const kept = (i) => { if (!spot) return false; const u = ((i % n) + 0.5) / n, v = (Math.floor(i / n) + 0.5) / n; return u >= spot[0] && u <= spot[2] && v >= spot[1] && v <= spot[3]; };
  for (let i = 0; i < a.length; i++) { if (a[i] && b[i]) both++; else if (a[i]) onlyA++; else if (b[i]) { if (kept(i)) inSpot++; else onlyB++; } }
  return { both, onlyWhole: onlyA, onlyDamaged: onlyB, inBrokenSpot: inSpot };
}

// ---------- Drawing ----------

let renderer, scene, camera, env;
export function stage(canvas) {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  scene = new THREE.Scene();
  scene.background = new THREE.Color(0x9a9a96);
  env = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = env;
  const sun = new THREE.DirectionalLight(0xffffff, 1.4);
  sun.position.set(2, 4, 3);
  scene.add(sun);
  camera = new THREE.PerspectiveCamera(60, 16 / 9, 0.001, 100);
  return { renderer, scene, camera };
}

// Puts the camera at the hero angle: turned `turn` degrees from the front (+Z) toward +X, tilted `tilt` degrees down.
// At `distance` metres from the target when given, or far enough to fill the frame with `fit`.
// `wide` fits a long row by its width and height rather than its bounding sphere, so it fills the frame.
export function look(target, { turn, tilt, distance, fit, width, height, wide = false }) {
  renderer.setSize(width, height, false);
  camera.aspect = width / height;
  const t = THREE.MathUtils.degToRad(turn), p = THREE.MathUtils.degToRad(tilt);
  const dir = new THREE.Vector3(Math.sin(t) * Math.cos(p), Math.sin(p), Math.cos(t) * Math.cos(p));
  let d = distance;
  if (!d && wide) {
    const half = THREE.MathUtils.degToRad(camera.fov / 2), across = Math.atan(Math.tan(half) * camera.aspect), size = fit.getSize(new THREE.Vector3());
    d = Math.max((size.x / 2) * 1.08 / Math.tan(across), (size.y / 2) * 1.3 / Math.tan(half)) + size.z / 2;
  } else if (!d) {
    const s = new THREE.Sphere(); fit.getBoundingSphere(s);
    const half = THREE.MathUtils.degToRad(camera.fov / 2);
    d = (s.radius * 1.15) / Math.sin(Math.min(half, Math.atan(Math.tan(half) * camera.aspect)));
  }
  camera.near = Math.max(0.001, d / 200);
  camera.position.copy(target).addScaledVector(dir, d);
  camera.lookAt(target);
  camera.updateProjectionMatrix();
}

export function draw(objects) {
  const holder = new THREE.Group();
  objects.forEach((o) => holder.add(o));
  scene.add(holder);
  renderer.render(scene, camera);
  scene.remove(holder);
}

// How tall the object stands on screen, in pixels, from its box corners.
export function screenHeight(group, height) {
  const b = box(group), ys = [];
  for (const x of [b.min.x, b.max.x]) for (const y of [b.min.y, b.max.y]) for (const z of [b.min.z, b.max.z]) ys.push(new THREE.Vector3(x, y, z).project(camera).y);
  return ((Math.max(...ys) - Math.min(...ys)) / 2) * height;
}

// Writes text that reads upright on the model, centered on (x, y) in UV-pixel terms.
export function upright(ctx, text, x, y) {
  ctx.save(); ctx.translate(x, y); ctx.scale(1, -1);
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.fillText(text, 0, 0);
  ctx.restore();
}

export function canvasTexture(size, paint) {
  const c = document.createElement("canvas");
  c.width = c.height = size;
  const ctx = c.getContext("2d");
  ctx.translate(0, size); ctx.scale(1, -1);   // draw in UV terms: y = v * size, v = 0 at the bottom. Text must flip back (see upright)
  paint(ctx, size);
  const t = new THREE.CanvasTexture(c);   // flipY stays on, so the canvas's bottom row is v = 0
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return { texture: t, canvas: c };
}
