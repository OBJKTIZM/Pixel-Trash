// Probe: hand truck. Builds every variant, state and two damages from spec.json, and measures them back.
// Built only from the spec, the shared lists and the map's rules. Each "guess N" is explained in report.md.
import { THREE, mm, resolve, spin, along, finish, points, canvasTexture, nameParts, pathPoints, detailAt, marker } from "../tools/probe.js";

export const damages = ["bent", "deflated"];   // the frame's damage, and the one this spec added to the shared lists
export const showcase = ["standard 50 in", "tall 54 in", "convertible 52 in", "appliance 60 in"];   // all four, so each gets its own shots

// Triangle steps, in the shared lists' order. Tubes, grips and the axle are already on 6 sides, so rule 3 only reaches the casters.
// Nothing is seen through an opening (rule 4). The wheels are the main round parts, a must-have, and already on the class's
// lowest count, so rule 6 only goes up. The nose plate's beveled front edge is in the layout, so it stays.
export const ladder = {
  down: [
    { rule: 1, what: "the tire valves and the strap's ratchet move into the texture, keeping their names", set: { smallParts: false } },
    { rule: 2, what: "the cross straps' bow and the wheel guards' arc drop the rings between their ends and middle", set: { bowRings: false } },
    { rule: 3, what: "the casters drop from 12 sides to 6", set: { casterSides: 6 } },
    { rule: 5, what: "the tires' rounded shoulders become one bevel, and a solid tire's beveled edge a hard edge", set: { shoulders: "flat" } },
  ],
  up: [
    { rule: 6, what: "the wheels get the class's top count of sides", set: { wheelSides: "top" } },
    { rule: 2, what: "the rails' and handle's bends curve round twice the tube's thickness, up to three pieces each", set: { roundBends: true } },
  ],
};

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const X = V(1, 0, 0), Y = V(0, 1, 0);

// The texture layout, in UV, with gaps between parts.
const T = {
  railL: [0, 0.88, 1, 0.99], railR: [0, 0.76, 1, 0.87], strap: [0, 0.64, 1, 0.74],
  noseTop: [0, 0.4, 0.38, 0.62], noseRest: [0.4, 0.4, 0.6, 0.62], spare: [0.62, 0.4, 0.99, 0.62],
  tire: [0, 0.22, 1, 0.38], hub: [0.09, 0.11, 0.085],
  grip: [0.2, 0.12, 0.4, 0.2], guard: [0.2, 0.02, 0.4, 0.1], axle: [0.42, 0.12, 0.6, 0.2], belt: [0.42, 0.02, 0.6, 0.1],
  ratchet: [0.62, 0.12, 0.76, 0.2], bar: [0.62, 0.02, 0.76, 0.1], casterTire: [0.78, 0.12, 0.99, 0.2], casterMetal: [0.78, 0.02, 0.99, 0.1],
};

// ---------- Helpers ----------

function raw(pos, uv, idx) {
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  return g;
}

function merge(geos) {
  const pos = [], nor = [], uv = [], idx = [];
  for (const g of geos) {
    if (!g.attributes.normal) g.computeVertexNormals();
    const base = pos.length / 3;
    pos.push(...g.attributes.position.array); nor.push(...g.attributes.normal.array); uv.push(...g.attributes.uv.array);
    idx.push(...Array.from(g.index.array, (i) => i + base));
  }
  const m = raw(pos, uv, idx);
  m.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  return m;
}

// Cross-sections, counterclockwise, as [along the side vector, along the normal].
const hex = (r) => Array.from({ length: 6 }, (_, k) => [r * Math.cos((k * Math.PI) / 3), r * Math.sin((k * Math.PI) / 3)]);   // corners on ±side
const bar = (w, t) => [[-w / 2, -t / 2], [w / 2, -t / 2], [w / 2, t / 2], [-w / 2, t / 2]];
const channel = (h, wall) => [[-h, -h], [h, -h], [h, h], [h - wall, h], [h - wall, -h + wall], [-h + wall, -h + wall], [-h + wall, h], [-h, h]];

// Sweeps a cross-section along a path, with mitred joints and flat end caps. `side` is the section's first axis at the start.
function sweep(path, profile, side, rect, { round = false } = {}) {
  const [u0, v0, u1, v1] = rect;
  const dirs = path.slice(1).map((p, i) => p.clone().sub(path[i]).normalize());
  const len = [0];
  for (let i = 1; i < path.length; i++) len.push(len[i - 1] + path[i].distanceTo(path[i - 1]));
  const frames = [];   // one [side, normal] per segment, carried round each bend
  let a = side.clone();
  dirs.forEach((d, i) => {
    if (i) a.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(dirs[i - 1], d));
    a = a.clone().sub(d.clone().multiplyScalar(a.dot(d))).normalize();
    frames.push([a.clone(), d.clone().cross(a)]);
  });
  const ring = (i) => {
    const s = Math.max(0, i - 1), d = dirs[s], [p, q] = frames[s];
    const n = i === 0 || i === path.length - 1 ? d : d.clone().add(dirs[i]).normalize();
    return profile.map(([x, y]) => {
      const o = p.clone().multiplyScalar(x).add(q.clone().multiplyScalar(y));
      return path[i].clone().add(o).sub(d.clone().multiplyScalar(o.dot(n) / d.dot(n)));
    });
  };
  const rings = path.map((_, i) => ring(i)), n = profile.length;
  const pos = [], uv = [], idx = [];
  const u = (i) => u0 + (u1 - u0) * (len[i] / len.at(-1));
  if (round) {
    rings.forEach((r, i) => { for (let k = 0; k <= n; k++) { const p = r[k % n]; pos.push(p.x, p.y, p.z); uv.push(u(i), v0 + (v1 - v0) * (k / n)); } });
    for (let i = 0; i < rings.length - 1; i++) for (let k = 0; k < n; k++) {
      const A = i * (n + 1) + k, B = A + 1, D = A + n + 1, C = D + 1;
      idx.push(A, B, C, A, C, D);
    }
  } else {
    for (let k = 0; k < n; k++) {
      const base = pos.length / 3;
      rings.forEach((r, i) => { for (const j of [0, 1]) { const p = r[(k + j) % n]; pos.push(p.x, p.y, p.z); uv.push(u(i), v0 + (v1 - v0) * ((k + j) / n)); } });
      for (let i = 0; i < rings.length - 1; i++) { const A = base + 2 * i; idx.push(A, A + 1, A + 3, A, A + 3, A + 2); }
    }
  }
  const sideGeo = raw(pos, uv, idx);
  if (round) finish([sideGeo]); else sideGeo.computeVertexNormals();
  const caps = [];
  const faces = THREE.ShapeUtils.triangulateShape(profile.map(([x, y]) => new THREE.Vector2(x, y)), []);
  for (const end of [0, rings.length - 1]) {
    const p = [], t = [], i = [];
    rings[end].forEach((q, k) => { p.push(q.x, q.y, q.z); t.push(u0 + 0.004 + (k % 2) * 0.006, v0 + 0.004 + (k > n / 2 ? 0.006 : 0)); });
    for (const [A, B, C] of faces) end === 0 ? i.push(A, C, B) : i.push(A, B, C);
    caps.push(raw(p, t, i));
  }
  return merge([sideGeo, ...caps]);
}

// A convex outline in [z, y], pushed from x0 to x1. Faces looking up get `top` (x across, z up the texture), the rest `rest`.
function prism(outline, x0, x1, rest, top = rest) {
  const zs = outline.map((p) => p[0]), ys = outline.map((p) => p[1]);
  const [za, zb, ya, yb] = [Math.min(...zs), Math.max(...zs), Math.min(...ys), Math.max(...ys)];
  const cz = zs.reduce((s, v) => s + v, 0) / zs.length, cy = ys.reduce((s, v) => s + v, 0) / ys.length, centre = V((x0 + x1) / 2, cy, cz);
  const geos = [];
  const face = (pts) => {
    const n = pts[1].clone().sub(pts[0]).cross(pts[2].clone().sub(pts[0]));
    const mid = pts.reduce((s, p) => s.add(p), V(0, 0, 0)).divideScalar(pts.length);
    if (n.dot(mid.sub(centre)) < 0) { pts.reverse(); n.negate(); }
    n.normalize();
    const up = n.y > 0.5, r = up ? top : rest, pos = [], uv = [], idx = [];
    for (const p of pts) {
      pos.push(p.x, p.y, p.z);
      const a = Math.abs(n.x) > 0.5 ? (p.z - za) / (zb - za || 1) : (p.x - x0) / (x1 - x0 || 1);
      const b = up ? (p.z - za) / (zb - za || 1) : Math.abs(n.y) > 0.5 ? (p.z - za) / (zb - za || 1) : (p.y - ya) / (yb - ya || 1);
      uv.push(r[0] + (r[2] - r[0]) * a, r[1] + (r[3] - r[1]) * b);
    }
    for (let i = 1; i < pts.length - 1; i++) idx.push(0, i, i + 1);
    geos.push(raw(pos, uv, idx));
  };
  outline.forEach(([z, y], i) => { const [z2, y2] = outline[(i + 1) % outline.length]; face([V(x0, y, z), V(x1, y, z), V(x1, y2, z2), V(x0, y2, z2)]); });
  for (const x of [x0, x1]) face(outline.map(([z, y]) => V(x, y, z)));
  return merge(geos);
}

function slab(w, h, d, at, rect) {
  const g = new THREE.BoxGeometry(w, h, d), uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, rect[0] + (rect[2] - rect[0]) * uv.getX(i), rect[1] + (rect[3] - rect[1]) * uv.getY(i));
  g.translate(at.x, at.y, at.z);
  return g;
}

// A spun profile laid on its side, so it turns about x.
function spunX(profile, sides, uv, at, fractions) {
  const g = spin(profile, sides, uv, { fractions });
  finish([g]);
  g.rotateZ(-Math.PI / 2);
  g.translate(at.x, at.y, at.z);
  return g;
}

// A path with each corner curved round `R` (recipe: bends), at most 30 degrees a piece, never less than one piece.
// A corner of under a degree stays as it is; a curve too big for its two straight runs is shrunk to fit half of each.
function rounded(path, R) {
  const out = [path[0]];
  for (let i = 1; i < path.length - 1; i++) {
    const a = path[i - 1], b = path[i], c = path[i + 1];
    const u = b.clone().sub(a), v = c.clone().sub(b), la = u.length(), lc = v.length();
    u.normalize(); v.normalize();
    const turn = Math.acos(THREE.MathUtils.clamp(u.dot(v), -1, 1));
    if (turn < Math.PI / 180) { out.push(b); continue; }
    const pieces = Math.max(1, Math.ceil(turn / (Math.PI / 6) - 1e-9));   // step guess: a piece turns 30 degrees at most, so a right angle takes three
    const d = Math.min(R * Math.tan(turn / 2), la / 2, lc / 2);
    const p0 = b.clone().addScaledVector(u, -d), p1 = b.clone().addScaledVector(v, d);
    const centre = b.clone().add(v.clone().sub(u).normalize().multiplyScalar(d / Math.tan(turn / 2) / Math.cos(turn / 2)));
    const e0 = p0.clone().sub(centre), e1 = p1.clone().sub(centre);
    for (let k = 0; k <= pieces; k++) {
      const t = k / pieces;
      out.push(centre.clone().add(e0.clone().multiplyScalar(Math.sin((1 - t) * turn) / Math.sin(turn))).add(e1.clone().multiplyScalar(Math.sin(t * turn) / Math.sin(turn))));
    }
  }
  out.push(path.at(-1));
  return out;
}

// ---------- The layout ----------

// Where everything sits, in mm, from the sizes alone. Used by the build and by the range test.
function plan(s, { aluminum }) {
  const H = s.height, D = s.depth, R = s["wheel diameter"] / 2, tw = s["tire width"], t = s.tube, npw = s["nose plate width"], npd = s["nose plate depth"];
  const hz = aluminum ? t / 2 : (t / 2) * Math.cos(Math.PI / 6);   // half the rail, front to back
  const plateT = 6;
  const back = D / 2 - npd;                       // guess 3: the plate's back edge; the rails stand on it
  const zr = back + hz;                           // the rails' middle line
  const axle = back - R;                          // guess 4: the wheels' fronts reach the plate's back edge
  const gap = 10;
  const railOuter = Math.min(npw / 2, s.width / 2 - tw - gap);   // guess 7: at the plate's edges, pulled in where the wheels would not fit outside
  const rx = railOuter - t / 2;
  const wx = s.width / 2 - tw / 2;
  const gripR = (t + 8) / 2;                      // guess 14
  const topY = H - gripR * Math.cos(Math.PI / 6); // guess 6: height is to the top of the grip
  const reach = zr + D / 2;                       // guess 5: how far back the handle goes, to fill the depth
  return { H, D, R, tw, t, npw, npd, hz, plateT, back, zr, axle, railOuter, rx, wx, gripR, topY, reach, gap };
}

// ---------- Build ----------

function buildModel(spec, { variant, state = "whole", damage = null, sizes: picks = {}, picks: chosen = {}, switches: flipped = {}, step = 0 }) {
  const detail = damage ? {} : detailAt(ladder, step);   // a damaged build keeps the model as built
  const facts = spec.facts;
  const r = resolve(facts, variant, picks, { picks: chosen, switches: flipped }), s = r.sizes, material = r.material;
  const own = facts.variants?.[variant] || {};
  const named = [];
  const cls = spec.classes[variant]?.class ?? "medium";
  const first = (name) => facts.picks[name].split(",")[0].trim();   // guess 1: the first pick listed is the default
  const handle = r.picks.handle ?? first("handle");
  const tireKind = r.picks.tire ?? first("tire");
  const frameKind = r.picks.frame ?? first("frame");
  const aluminum = /aluminum/.test(frameKind), pneumatic = /pneumatic/.test(tireKind);
  const guards = r.switches.includes("wheel guards");   // guess 2: the switch starts on
  const has = (n) => r.fixed.includes(n) || r.loose.includes(n);
  const classSides = spec.shared.classTable[cls].sides;
  const builtSides = classSides[0];   // guess 11: the class's lower number for the wheels
  const sides = detail.wheelSides === "top" ? classSides.at(-1) : builtSides;
  const q = plan(s, { aluminum });
  const { H, D, R, tw, t, npw, npd, hz, plateT, back, zr, axle, rx, wx, gripR, topY, reach } = q;
  const at = (x, y, z) => V(mm(x), mm(y), mm(z));
  const tubeShape = (scale = 1) => hex(mm((t / 2) * scale));
  const paths = [];   // the frame's tube paths, for outline editing (map part 6): [id, mesh, path]
  const framed = (name, path) => { paths.push([name, name, path]); return path; };
  // step guess: only the rails and the handle's tubes get curved bends; the straps' and guards' curves are already drawn in rings
  const bends = (path) => (detail.roundBends ? rounded(path, mm(2 * t)) : path);
  const rail = (path, rect) => sweep(bends(path), aluminum ? channel(mm(t / 2), mm(5)) : tubeShape(), X, rect, { round: !aluminum });   // guess 8
  const tube = (path, rect, side = X) => sweep(path, tubeShape(), side, rect, { round: true });
  const parts = [];   // [name, geometry]
  const add = (name, g) => parts.push([name, g]);
  const markers = [];   // [name, where]: pieces moved into the texture (triangle steps, rule 1)
  const toTexture = (name, where) => markers.push([name, where]);

  // The nose plate. guess 3: 6 mm thick, the last 25 mm sloping down to a 1 mm edge.
  const front = D / 2;
  add("nose plate", prism([[back, 0], [front, 0], [front, 1], [front - 25, plateT], [back, plateT]].map(([z, y]) => [mm(z), mm(y)]), mm(-npw / 2), mm(npw / 2), T.noseRest, T.noseTop));

  // The rails and the handle. guess 5: straight to 72% of the height, back in two steps, then level to the rearmost point.
  const yb = 0.72 * H;
  const lower = [plateT, ...(damage === "bent" ? [0.5 * H, 0.58 * H, 0.65 * H] : [])].map((y) => [y, zr]);   // guess 23: rings to bend
  const bend = [[yb, zr], [0.88 * H, zr - 0.35 * reach], [topY, zr - 0.6 * reach]];
  const side = (x, pts, shift = 0) => pts.map(([y, z]) => at(x + shift, y, z));
  const rear = -D / 2;
  let gripLegs;   // [x, from z, to z]
  if (handle === "dual handles") {
    for (const [name, x, rect] of [["rail left", -rx, T.railL], ["rail right", rx, T.railR]]) add(name, rail(framed(name, side(x, [...lower, ...bend, [topY, rear]])), rect));
    gripLegs = [-rx, rx].map((x) => [x, zr - 0.6 * reach - 8, rear]);
  } else if (handle === "continuous loop") {   // guess 16: both rails bend back and one run crosses at the rearmost point
    const cross = rear + t / 2;
    add("rail", rail(framed("rail", [...side(-rx, [...lower, ...bend, [topY, cross]]), ...side(rx, [...lower, ...bend, [topY, cross]]).reverse()]), T.railL));
    gripLegs = [-rx, rx].map((x) => [x, zr - 0.6 * reach - 8, cross + t]);
  } else {   // p-handle. guess 15: a bar across the rails at 72%, and one loop half as wide rising from its middle
    for (const [name, x, rect] of [["rail left", -rx, T.railL], ["rail right", rx, T.railR]]) add(name, rail(framed(name, side(x, [...lower, [yb, zr]])), rect));
    add("handle bar", tube(framed("handle bar", [at(-rx - t / 2, yb, zr), at(rx + t / 2, yb, zr)]), T.railR, Y));
    const lx = rx / 2, cross = rear + t / 2, up = [[yb, zr], [0.88 * H, zr - 0.35 * reach], [topY, zr - 0.6 * reach], [topY, cross]];
    add("handle loop", rail(framed("handle loop", [...side(-lx, up), ...side(lx, up).reverse()]), T.railR));
    gripLegs = [-lx, lx].map((x) => [x, zr - 0.6 * reach - 8, cross + t]);
  }
  // guess 14: grips are sleeves over the level run at the top
  if (r.loose.includes("handle grip")) gripLegs.forEach(([x, z0, z1], i) => add(`grip ${i ? "right" : "left"}`, sweep([at(x, topY, z0), at(x, topY, z1)], hex(mm(gripR)), X, T.grip, { round: true })));

  // Cross straps. guess 9: three, 40 mm tall and 6 mm thick, bowing 60 mm, at 15%, 40% and 65% of the height.
  const bowAt = (x) => 60 * (1 - (x / rx) ** 2);
  if (r.fixed.includes("cross straps")) [0.15, 0.4, 0.65].forEach((f, i) => {
    const path = [-1, -0.5, 0, 0.5, 1].map((k) => at(k * rx, f * H, back - 3 - bowAt(k * rx)));
    framed(`cross strap ${i + 1}`, path);   // the outline points keep all five
    add(`cross strap ${i + 1}`, sweep(detail.bowRings === false ? [path[0], path[2], path[4]] : path, bar(mm(40), mm(6)), Y, T.strap));
  });

  // Axle and brackets. guess 10: a 16 mm rod; each bracket a 6 mm plate from the foot of the rail back to the axle.
  const flatDrop = damage === "deflated" ? 20 : 0;   // guess 22: how far the right wheel's rim drops
  add("axle", tube(framed("axle", [at(-wx, R, axle), at(-rx, R, axle), at(rx, R, axle), at(wx, R - flatDrop, axle)]), T.axle, Y));
  const ax = parts.at(-1)[1].attributes.position;   // thin the axle from tube size to 16 mm round its own line
  for (let i = 0; i < ax.count; i++) {
    const x = ax.getX(i) * 1000, line = mm(R - (x > rx ? (flatDrop * (x - rx)) / (wx - rx) : 0));
    ax.setY(i, line + (ax.getY(i) - line) * (16 / t)); ax.setZ(i, mm(axle) + (ax.getZ(i) - mm(axle)) * (16 / t));
  }
  for (const [name, x] of [["bracket left", -rx], ["bracket right", rx]]) {
    const outline = [[zr, plateT], [zr, 1.8 * R], [axle - 20, R + 22], [axle - 20, R - 22]].map(([z, y]) => [mm(z), mm(y)]);
    add(name, prism(outline, mm(x - 3), mm(x + 3), T.axle));
  }

  // The wheels. guess 11: a corner at the bottom, so the wheel touches the ground. guess 12: tire and hub shapes.
  const hr = 0.55 * R;
  const tireFull = pneumatic
    ? [[hr, -0.3 * tw], [0.78 * R, -0.5 * tw], [0.94 * R, -0.46 * tw], [R, -0.28 * tw], [R, 0.28 * tw], [0.94 * R, 0.46 * tw], [0.78 * R, 0.5 * tw], [hr, 0.3 * tw]]
    : [[hr, -0.5 * tw], [R - 6, -0.5 * tw], [R, -0.5 * tw + 6], [R, 0.5 * tw - 6], [R - 6, 0.5 * tw], [hr, 0.5 * tw]];
  // Rule 5. step guess: a pneumatic tire stops at one bevel, since its round shoulder is what tells it from a solid one (recipe step 6).
  // The rings keep their places on the texture, so the tread's groove stays put; a solid tire's hard corner takes its bevel's middle.
  const tireAt = along(tireFull);
  const [tireProfile, tireFractions] = detail.shoulders !== "flat" ? [tireFull, undefined]
    : pneumatic ? [[0, 1, 3, 4, 6, 7].map((i) => tireFull[i]), [0, 1, 3, 4, 6, 7].map((i) => tireAt[i])]
    : [[tireFull[0], [R, -0.5 * tw], [R, 0.5 * tw], tireFull[5]], [tireAt[0], (tireAt[1] + tireAt[2]) / 2, (tireAt[3] + tireAt[4]) / 2, tireAt[5]]];
  // step guess: with more sides, the hub's print shrinks to fit inside the one as built, so the wheel uses no new texels
  const hubUV = { polar: [T.hub[0], T.hub[1], T.hub[2] * (sides > builtSides ? Math.cos(Math.PI / builtSides) : 1)] };
  const face = pneumatic ? 0.3 : 0.5;   // where the hub's face starts
  const m2 = (p) => p.map(([a, b]) => [mm(a), mm(b)]);
  for (const [name, sx] of [["left", -1], ["right", 1]]) {
    const c = at(sx * wx, R, axle);
    const tire = spunX(m2(tireProfile), sides, { rect: T.tire }, c, tireFractions);
    const hub = merge([
      spunX(m2([[0, -(face + 0.1) * tw], [0.35 * hr, -(face + 0.1) * tw], [hr, -face * tw]]), sides, hubUV, c),
      spunX(m2([[hr, face * tw], [0.35 * hr, (face + 0.1) * tw], [0, (face + 0.1) * tw]]), sides, hubUV, c),
    ]);
    if (!pneumatic) { hub.translate(-c.x, 0, 0); hub.scale(0.82, 1, 1); hub.translate(c.x, 0, 0); }   // a solid tire's hub stays inside its width
    const valveAt = at(sx * (wx + 0.38 * tw), R + 0.72 * hr, axle);
    const valve = pneumatic && detail.smallParts !== false ? slab(mm(10), mm(18), mm(10), valveAt, T.casterTire) : null;
    if (pneumatic && !valve) toTexture(`valve ${name}`, valveAt);   // rule 1; the recipe prints a pneumatic tire's valve anyway
    if (damage === "deflated" && sx === 1 && pneumatic) {   // guess 22: the rim drops, the tire's bottom goes flat and spreads
      hub.translate(0, mm(-flatDrop), 0); valve?.translate(0, mm(-flatDrop), 0);
      const p = tire.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const y = p.getY(i) * 1000, low = THREE.MathUtils.clamp((R - y) / R, 0, 1);
        let ny = y - flatDrop;
        if (ny < 0.2 * R && y < R) ny = Math.max(0, ny * 0.25);
        p.setY(i, mm(ny)); p.setX(i, c.x + (p.getX(i) - c.x) * (1 + 0.6 * low * low));
      }
      tire.computeVertexNormals();
    }
    add(`tire ${name}`, tire); add(`hub ${name}`, hub);
    if (valve) add(`valve ${name}`, valve);
  }

  // Wheel guards. guess 13: a 6 mm strip from the rail to the wheel's outer face, 10 mm clear, from 10° ahead of the top to 60° back, with a stay.
  if (guards) for (const [name, sx] of [["left", -1], ["right", 1]]) {
    const inner = rx, outer = s.width / 2, w = outer - inner, cx = (sx * (outer + inner)) / 2, rr = R + 13;
    const arc = (detail.bowRings === false ? [-10, 25, 60] : [-10, 7.5, 25, 42.5, 60]).map((d) => { const a = THREE.MathUtils.degToRad(d); return at(cx, R + rr * Math.cos(a), axle - rr * Math.sin(a)); });
    const stay = [at(sx * rx, R + rr, zr), arc[0].clone().setX(mm(sx * (rx + 10)))];
    add(`guard ${name}`, merge([sweep(arc, bar(mm(w), mm(6)), X, T.guard), sweep(stay, bar(mm(20), mm(6)), X, T.guard)]));
  }

  // The caster bar and casters. guess 17: 100 mm casters, 32 mm wide, 125 mm from mount to ground.
  const casterD = 100, casterW = 32, casterH = 125;
  const lying = /lying/.test(state);
  const g0 = [R, axle - R];   // the wheels' contact point, [y, z], when lying back
  const slope = (g0[1] - (rear - 20)) / (H - g0[0]);   // guess 19: the ground, lying back, passes 20 mm under the far end of the handle
  const norm = Math.hypot(1, slope);
  const casterInfo = {};
  if (r.fixed.includes("caster bar")) {   // guess 18: pivots on lugs 75 mm behind the rails at 68% of the height
    const yp = 0.68 * H, zp = back - 75, cx = rx - 40;
    const ground = g0[1] - slope * (yp - g0[0]);
    const up = [slope / norm, 1 / norm];   // [y, z] away from the ground
    const centre = [yp, ground + (casterD / 2) * norm], mount = [centre[0] + (casterH - casterD / 2) * up[0], centre[1] + (casterH - casterD / 2) * up[1]];
    const arm = Math.hypot(mount[0] - yp, mount[1] - zp);
    const dir = lying ? [(mount[0] - yp) / arm, (mount[1] - zp) / arm] : [-1, 0];   // [y, z] along the arm: out behind, or down the rails' back
    const down = lying ? [-up[0], -up[1]] : [-1, 0];                                 // [y, z] from mount to wheel
    const end = [yp + dir[0] * arm, zp + dir[1] * arm];
    casterInfo.arm = arm;
    const barParts = [
      tube([at(-rx, yp, zp), at(rx, yp, zp)], T.bar, Y),
      tube([at(-cx - 20, end[0], end[1]), at(cx + 20, end[0], end[1])], T.bar, Y),
      ...[-rx, rx].map((x) => tube([at(x, yp, zr), at(x, yp, zp)], T.bar)),
      ...[-cx, cx].map((x) => tube([at(x, yp, zp), at(x, end[0], end[1])], T.bar)),
    ];
    add("caster bar", merge(barParts));
    if (r.loose.includes("caster")) for (const [name, x] of [["left", -cx], ["right", cx]]) {
      const turn = Math.atan2(-down[1], -down[0]);   // about x, from straight down
      const place = (g) => { g.rotateX(turn); g.translate(mm(x), mm(end[0]), mm(end[1])); return g; };
      const half = casterW / 2, wr = casterD / 2, drop = casterH - wr;
      const wheel = spunX(m2([[0, -half], [0.75 * wr, -half], [wr, -half * 0.6], [wr, half * 0.6], [0.75 * wr, half], [0, half]]), detail.casterSides ?? 12, { rect: T.casterTire }, at(0, -drop, 0));
      const fork = merge([
        slab(mm(casterW + 16), mm(8), mm(50), at(0, -4, 0), T.casterMetal),
        ...[-1, 1].map((k) => slab(mm(5), mm(drop + 6), mm(30), at(k * (half + 4), -(drop + 6) / 2, 0), T.casterMetal)),
      ]);
      add(`caster ${name}`, place(wheel)); add(`caster fork ${name}`, place(fork));
    }
  }

  // The strap and its ratchet. guess 20: a 50 mm belt flat across the front of the rails at 55%, the ratchet right of the middle.
  if (r.fixed.includes("strap")) {
    const y = 0.55 * H, z = zr + hz + 3, w = rx + t / 2;
    add("strap", sweep([at(-w, y, z), at(w, y, z)], bar(mm(50), mm(6)), Y, T.belt));
    // step guess: the ratchet, a 90 mm box on a 1.5 m truck, counts as a small part for rule 1
    if (detail.smallParts === false) toTexture("ratchet", at(rx * 0.5, y, z + 17));
    else add("ratchet", merge([slab(mm(90), mm(60), mm(28), at(rx * 0.5, y, z + 17), T.ratchet), slab(mm(70), mm(18), mm(16), at(rx * 0.5, y + 34, z + 30), T.ratchet)]));
  }
  // Stair glides. guess 21: a 40 mm belt behind each rail, 15 mm off it, from 28% to 66%, on a block at each end.
  if (r.fixed.includes("stair glides")) for (const [name, x] of [["left", -rx], ["right", rx]]) {
    const z = back - 18, y0 = 0.28 * H, y1 = 0.66 * H;
    add(`stair glide ${name}`, merge([sweep([at(x, y0, z), at(x, y1, z)], bar(mm(40), mm(6)), X, T.belt), ...[y0, y1].map((y) => slab(mm(40), mm(40), mm(18), at(x, y, back - 9), T.belt))]));
  }

  // guess 23: bent. Above half height the frame leans toward +X, 150 mm at the top, and the handle drops back 40 mm.
  if (damage === "bent") for (const [name, g] of parts) {
    if (/tire|hub|valve|axle/.test(name)) continue;
    const p = g.attributes.position, y0 = mm(0.5 * H);
    for (let i = 0; i < p.count; i++) {
      const k = Math.max(0, (p.getY(i) - y0) / (mm(H) - y0));
      p.setX(i, p.getX(i) + mm(150) * k * k); p.setZ(i, p.getZ(i) - mm(40) * k * k); p.setY(i, p.getY(i) - mm(60) * k * k * k);
    }
    g.computeVertexNormals();
  }

  // Lying back: turned so the ground under wheels and casters is flat, the nose plate standing at the front. Then centred again.
  const pose = new THREE.Matrix4();
  if (lying) {
    const d = [1 / norm, -slope / norm], n = [slope / norm, 1 / norm];   // along the ground toward the handle, and up from it, as [y, z]
    pose.set(
      1, 0, 0, 0,
      0, n[0], n[1], -(n[0] * mm(g0[0]) + n[1] * mm(g0[1])),
      0, -d[0], -d[1], d[0] * mm(g0[0]) + d[1] * mm(g0[1]),
      0, 0, 0, 1);
    for (const [, g] of parts) g.applyMatrix4(pose);
    const all = new THREE.Box3();
    for (const [, g] of parts) { g.computeBoundingBox(); all.union(g.boundingBox); }
    const c = all.getCenter(new THREE.Vector3()), shift = new THREE.Matrix4().makeTranslation(-c.x, -all.min.y, -c.z);
    for (const [, g] of parts) g.applyMatrix4(shift);
    pose.premultiply(shift);
  }

  const texSize = spec.shared.classTable[cls].texture;
  const { texture, canvas } = canvasTexture(texSize, (ctx, size) => paint(ctx, size, { aluminum }));
  const mat = new THREE.MeshStandardMaterial({ name: [].concat(material).join(", "), map: texture, roughness: 0.55, metalness: 0.2 });   // guess 25
  const group = new THREE.Group();
  group.name = "hand truck";
  // The frame's bends and ends, posed like the parts (lying back turns them too).
  if (!damage) group.userData.points = paths.flatMap(([id, mesh, path]) => pathPoints(id, mesh, path.map((v) => v.clone().applyMatrix4(pose))));
  for (const [name, g] of parts) { g.computeBoundingBox(); g.computeBoundingSphere(); const m = new THREE.Mesh(g, mat); m.name = name; group.add(m); }
  for (const [name, where] of markers) group.add(marker(name, where.clone().applyMatrix4(pose).toArray()));
  const mid = (T.noseTop[0] + T.noseTop[2]) / 2;
  return { group, canvas, texSize, named, material, sizes: s, state, sides, frontUV: [mid, (T.noseTop[1] + T.noseTop[3]) / 2], frontMesh: "nose plate", unpose: pose.clone().invert(), plan: q, casterInfo };
}

// guess 24: tints are placeholders. No label is placed.
function paint(ctx, n, { aluminum }) {
  const frame = aluminum ? "#b4b8bb" : "#a8322a";
  const R = ([u0, v0, u1, v1], color) => { ctx.fillStyle = color; ctx.fillRect(u0 * n, v0 * n, (u1 - u0) * n, (v1 - v0) * n); };
  R([0, 0, 1, 1], "#777");
  for (const r of [T.railL, T.railR, T.strap, T.noseTop, T.noseRest, T.guard, T.bar]) R(r, frame);
  R(T.spare, "#c4c6c8");                                   // bare metal, kept for broken edges
  R(T.tire, "#232326");
  R([T.tire[0], 0.286, T.tire[2], 0.314], "#101012");       // a groove round the tread
  const [cu, cv, cr] = T.hub;
  R([cu - cr - 0.004, cv - cr - 0.004, cu + cr + 0.004, cv + cr + 0.004], "#d9d4c4");
  ctx.fillStyle = "#8c887c"; ctx.beginPath(); ctx.arc(cu * n, cv * n, cr * 0.3 * n, 0, 7); ctx.fill();
  R(T.grip, "#1c1c1f"); R(T.axle, "#6f7377"); R(T.belt, "#4c4a3c"); R(T.ratchet, "#b9bdc0"); R(T.casterTire, "#26262a"); R(T.casterMetal, "#9a9ea2");
  // scuffed bare edge along the nose plate's front
  R([T.noseTop[0], T.noseTop[3] - 0.012, T.noseTop[2], T.noseTop[3]], "#9a9ea2");
}

// ---------- Measuring ----------

// Measures the sizes the spec names, from the mesh. A truck lying back is turned upright first.
export function measure(model) {
  const { group, sides, unpose } = model;
  const P = points(group).map((p) => { const v = new THREE.Vector3(p.x, p.y, p.z).applyMatrix4(unpose); return { x: v.x * 1000, y: v.y * 1000, z: v.z * 1000, part: p.part }; });
  const of = (re) => P.filter((p) => re.test(p.part));
  const span = (list, k) => Math.max(...list.map((p) => p[k])) - Math.min(...list.map((p) => p[k]));
  const out = {};
  out.height = { value: Math.max(...P.map((p) => p.y)), part: "ground to the top of the grips" };
  out.width = { value: span(P, "x"), part: "across the wheels" };
  out.depth = { value: span(P, "z"), part: "nose plate's front edge to the back of the handle" };
  const plate = of(/^nose plate$/);
  out["nose plate width"] = { value: span(plate, "x") };
  out["nose plate depth"] = { value: span(plate, "z") };
  const tire = of(/^tire left$/);
  const cy = (Math.max(...tire.map((p) => p.y)) + Math.min(...tire.map((p) => p.y))) / 2, cz = (Math.max(...tire.map((p) => p.z)) + Math.min(...tire.map((p) => p.z))) / 2;
  const rmax = Math.max(...tire.map((p) => Math.hypot(p.y - cy, p.z - cz)));
  out["wheel diameter"] = { corners: 2 * rmax, flats: 2 * rmax * Math.cos(Math.PI / sides) };
  out["tire width"] = { value: span(tire, "x") };
  const foot = of(/^rail/).filter((p) => p.y < 7 && p.x < 0);
  out.tube = { value: span(foot, "x"), part: "left rail's foot, side to side" };
  const rails = of(/^rail/).filter((p) => p.y < 7);
  out["rails, outside to outside"] = { value: span(rails, "x"), part: `${span(rails, "x").toFixed(1)} mm` };
  const w = of(/^tire/);
  out["wheels behind the handle's end"] = { value: 0, part: `the handle reaches ${(Math.min(...w.map((p) => p.z)) - Math.min(...P.map((p) => p.z))).toFixed(1)} mm behind the wheels` };
  if (model.casterInfo.arm) out["caster arm"] = { value: 0, part: `${model.casterInfo.arm.toFixed(1)} mm` };
  const box = new THREE.Box3().setFromObject(group), size = box.getSize(new THREE.Vector3()).multiplyScalar(1000);
  out["outline as posed"] = { value: 0, part: `${size.x.toFixed(0)} × ${size.z.toFixed(0)} × ${size.y.toFixed(0)} mm (across × along × tall)` };
  return out;
}

// Sizes that can't fit together. Used by the range test.
export function fits(spec, picks) {
  const { sizes: s } = resolve(spec.facts, null, picks);
  const problems = [];
  const q = plan(s, { aluminum: false });
  const behind = s.depth - s["nose plate depth"] - s["wheel diameter"];
  if (behind < 0) problems.push(`the wheels, behind the nose plate, reach ${(-behind).toFixed(0)} mm past the depth`);
  if (s["nose plate width"] / 2 > s.width / 2 - s["tire width"] - q.gap + 1e-9) problems.push("no room for the wheels outside rails set at the nose plate's edges");
  if (q.rx < s.tube) problems.push("the rails would touch each other");
  return problems;
}

// Named parts, by the layout's lines and the part phrases; repeats numbered from the front left.
const PART_OF = (n) => {
  let m;
  if ((m = /^rail (left|right)$/.exec(n))) return ["rail", m[1]];
  if (n === "rail") return "rails";
  if ((m = /^grip (left|right)$/.exec(n))) return ["handle grip", m[1]];
  if ((m = /^cross strap (\d+)$/.exec(n))) return ["cross strap", m[1]];
  if (/^bracket /.test(n)) return "axle";
  if ((m = /^(?:tire|hub|valve) (left|right)$/.exec(n))) return ["wheel", m[1]];
  if ((m = /^guard (left|right)$/.exec(n))) return ["wheel guard", m[1]];
  if ((m = /^caster(?: fork)? (left|right)$/.exec(n))) return ["caster", m[1]];
  if (n === "handle bar" || n === "handle loop") return "handle";   // the p-handle: one layout line, "handle"
  if (n === "ratchet") return "strap";
  if ((m = /^stair glide (left|right)$/.exec(n))) return ["stair glide", m[1]];
  return n;
};

export function build(spec, options) {
  const model = buildModel(spec, options);
  nameParts(model.group, PART_OF);
  return model;
}
