// Probe: shopping cart. Builds every variant, state and two damages from spec.json, and measures them back.
// Built only from the spec, the shared lists and the map's rules. Each "guess N" is explained in report.md.
// Axes: +Z is the direction of travel, +Y up. All numbers in this file are mm until a geometry is made.
import { THREE, mm, resolve, spin, finish, points, box, canvasTexture, upright, nameParts, pathPoints, detailAt, marker } from "../tools/probe.js";

export const damages = ["bent", "snapped"];
export const showcase = ["standard cart 6.3 cu ft", "compact cart 3.5 cu ft", "european trolley 180 l"];

// Triangle steps, in the shared lists' order. Going down, only the European trolley's coin lock can go (rule 1): the bends are
// already sharp (rule 2), tubes and wires are on 6 sides (rule 3), the panels are single faces (rule 4), the boxes have hard edges
// (rule 5), and the casters, the cart's main round parts and a must-have, are on the class's lowest count already (rule 6).
// step guess: the casters count as the main round parts (rule 6), not as small round parts (rule 3), which would take them to 6.
export const ladder = {
  down: [{ rule: 1, what: "the coin lock moves into the texture, keeping its name", set: { coinLock: false } }],   // step guess: a 70 mm box counts as a small part
  up: [
    { rule: 6, what: "the caster wheels get the class's top count of sides", set: { wheelSides: "top" } },
    { rule: 2, what: "the side tubes' and base frame's bends curve round twice the tube's thickness, up to three pieces each", set: { roundBends: true } },
  ],
};

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const HEX = Math.cos(Math.PI / 6);   // a 6-sided tube: across the flats is this share of across the corners

// ---------- The texture layout ----------
// guess 21: one texture for both materials. The top is the wire grid (the see-through material samples it), the bottom quarter is solid swatches.
const GRID = [0.004, 0.262, 0.996, 0.996];
const UV = {
  frame: [0.01, 0.02, 0.17, 0.23], grip: [0.19, 0.02, 0.27, 0.23], seat: [0.29, 0.02, 0.41, 0.23], bumper: [0.43, 0.02, 0.49, 0.23],
  tread: [0.63, 0.02, 0.645, 0.23], lock: [0.60, 0.02, 0.615, 0.23], broken: [0.575, 0.2, 0.59, 0.23], ad: [0.66, 0.02, 0.994, 0.215],
};
const WHEEL = [0.535, 0.12, 0.034];   // polar: the wheel's face

// ---------- Layout: every position, from the sizes ----------

function plan(s) {
  const t = s.tube, rw = s["rim wire"], L = s.length, H = s.height;
  const gripD = t + 6;                                        // guess 9: the grip adds 3 mm all round
  const handleY = H - gripD / 2;                              // guess 8: height is to the top of the grip
  const handleZ = -L / 2 + (gripD / 2) * HEX;                 // guess 6: the grip is the cart's rearmost point
  const rim = s["rim height"], floor = rim - s["basket depth"];  // guess 4: basket sizes are outside the rim wire; floor flat, depth straight down
  const bl = s["basket length"], bw = s["basket width"], fw = s["front taper"];   // guess 3: front taper is the basket's width at the front
  const back = Math.min(handleZ + 40, L / 2 - bl);            // guess 7: "just behind" is 40 mm, less if the basket would pass the cart's front
  const front = back + bl;
  const casterD = s["caster diameter"], wheelW = casterD / 4;  // guess 13: wheel width
  const casterHalf = wheelW / 2 + 8;                          // guess 13: fork plates 8 mm each side
  const baseY = casterD + 12 + t / 2;                         // guess 12: the frame's underside is 12 mm over the wheel
  const bumperR = t;                                          // guess 14: bumper is twice the tube across
  const frontZ = L / 2 - Math.max(bumperR, casterD / 2);      // guess 6: the cart's frontmost point is whatever sticks out most at the front corners. With a caster under the corner, that is its wheel
  const rearZ = frontZ - s.wheelbase;                         // guess 11: casters sit right under the frame's corners
  const rearX = s.width / 2 - casterHalf;                     // guess 5: width is across the rear casters
  const frontX = rearX * (fw / bw);                           // guess 10: the base frame narrows like the basket
  const underY = floor - t / 2 - 1;                           // guess 2: the side tubes run under the floor's edges
  return { t, rw, L, H, gripD, handleY, handleZ, rim, floor, bl, bw, fw, back, front, casterD, wheelW, casterHalf, baseY, bumperR, frontZ, rearZ, rearX, frontX, underY };
}

function buildModel(spec, { variant, state = "seat folded", damage = null, sizes: picks = {}, picks: chosen = {}, switches: flipped = {}, step = 0 }) {
  const detail = damage ? {} : detailAt(ladder, step);   // a damaged build keeps the model as built   // the caster wheel and finish picks look alike here (guess 29)
  const facts = spec.facts;
  const v = resolve(facts, variant, picks, { picks: chosen, switches: flipped });
  const s = v.sizes, p = plan(s);
  const named = [];
  const cls = spec.classes[variant]?.class ?? "medium";
  // A part the spec also lists as a switch follows the switch: the bottom rack is in both lists.
  const switchable = new Set((facts.switches || []).map((n) => String(n).split(",")[0].trim()));
  const has = (name) => (switchable.has(name) ? v.switches.includes(name) : v.loose.includes(name) || v.fixed.includes(name));
  const builtSides = 12;                                      // guess 15: a caster wheel takes 12 sides; tubes and wires take 6
  const wheelSides = detail.wheelSides === "top" ? spec.shared.classTable[cls].sides.at(-1) : builtSides;
  // step guess: with more sides, the wheel's face print shrinks to fit inside the one as built, so it uses no new texels
  const face = [WHEEL[0], WHEEL[1], WHEEL[2] * (wheelSides > builtSides ? Math.cos(Math.PI / builtSides) : 1)];
  const bends = (path, r, closed = false) => (detail.roundBends ? rounded(path, 4 * r, closed) : path);   // the recipe: twice the thickness

  // guess 17: the block lists a coin lock for every variant. Only the prose says which carts have one, so this needs the name.
  let coinLock = false;
  if (/european/.test(variant)) { coinLock = has("coin lock"); named.push("european trolley: the coin lock. The block lists it for every variant; only the prose says US carts have none"); }

  const meshes = [];   // [name, geometries, "solid" or "wire"]
  const add = (name, geos, kind = "solid") => meshes.push([name, geos, kind]);
  const bent = damage === "bent";
  const cuts = bent ? 6 : 1;                                  // extra pieces, only where damage has to bend
  const between = (a, b, n) => Array.from({ length: n - 1 }, (_, i) => a.clone().lerp(b, (i + 1) / n));

  // --- Side tubes, handle and base frame (the layout lines) ---
  const side = [], paths = [];   // the frame's tube paths, for outline editing (map part 6): [id, mesh, path in mm, closed]
  for (const k of [-1, 1]) {   // guess 2: each side tube has two bends: down the back, forward under the floor, then down to the front corner
    const path = [
      V(k * (s["handle width"] / 2 - p.t / 2), p.handleY, p.handleZ),
      V(k * (p.bw / 2 - p.t / 2), p.underY, p.back + p.t / 2),
      V(k * (p.fw / 2 - p.t / 2), p.underY, Math.min(p.front - p.t, p.frontZ - 60)),
      V(k * p.frontX, p.baseY, p.frontZ),
    ];
    paths.push([`side tube ${k < 0 ? "left" : "right"}`, "side tubes", path]);
    side.push(...tube(bends(path, p.t / 2), p.t / 2, UV.frame, { corner: "side" }));   // guess 16: bends are sharp mitres
  }
  add("side tubes", side);
  const hx = s["handle width"] / 2;
  add("handle bar", tube([V(-hx, p.handleY, p.handleZ), V(hx, p.handleY, p.handleZ)], p.t / 2, UV.frame, { corner: "up", caps: true }));
  if (has("handle grip")) {   // guess 9: the sleeve covers the bar between the side tubes
    const gx = hx - p.t;
    add("handle grip", tube([V(-gx, p.handleY, p.handleZ), V(gx, p.handleY, p.handleZ)], p.gripD / 2, UV.grip, { corner: "up", caps: true }));
  }
  const loop = [V(-p.rearX, p.baseY, p.rearZ), V(p.rearX, p.baseY, p.rearZ), V(p.frontX, p.baseY, p.frontZ), V(-p.frontX, p.baseY, p.frontZ)];
  paths.push(["handle bar", "handle bar", [V(-hx, p.handleY, p.handleZ), V(hx, p.handleY, p.handleZ)]], ["base frame", "base frame", loop, true]);
  add("base frame", tube(bends(loop, p.t / 2, true), p.t / 2, UV.frame, { closed: true, corner: "up" }));   // guess 1: nothing but the front corners joins it to the side tubes

  // --- Basket ---
  const r = p.rw / 2, rimY = p.rim - r * HEX;
  const bx = p.bw / 2 - r, fx = p.fw / 2 - r, bz = p.back + r, fz = p.front - r;
  const corners = [V(-bx, rimY, bz), V(bx, rimY, bz), V(fx, rimY, fz), V(-fx, rimY, fz)];
  const rimPath = [corners[0], corners[1], ...between(corners[1], corners[2], cuts), corners[2], corners[3], ...between(corners[3], corners[0], cuts)];
  paths.push(["rim wire", "rim wire", rimPath, true], ...corners.map((c, i) => [`corner wire ${i + 1}`, "corner wires", [V(c.x, p.floor, c.z), c]]));
  // step guess: the rim wire's corners stay sharp. Curving them pulls the basket width and front taper, measured at its corners, in 2 to 4 mm
  add("rim wire", tube(rimPath, r, UV.frame, { closed: true, corner: "side" }));
  add("corner wires", corners.flatMap((c) => tube([V(c.x, p.floor, c.z), c], r, UV.frame, { corner: "side", caps: false })));

  // Wire panels: flat, see-through, just inside the rim wire (guess 18). All sample one grid region at the same mm per texel (guess 19).
  const rackLen = p.frontZ - p.rearZ;
  const refU = Math.max(p.bl, rackLen), refV = Math.max(s["basket depth"], p.bw);
  const g = (a, b) => [GRID[0] + (GRID[2] - GRID[0]) * (a / refU), GRID[1] + (GRID[3] - GRID[1]) * (b / refV)];
  const inx = (z) => bx + (fx - bx) * ((z - bz) / (fz - bz)) - 1;
  const top = rimY - 1;
  const sidePanels = [];
  for (const k of [-1, 1]) sidePanels.push(panel(cuts, 1, (a) => { const z = bz + (fz - bz) * a; return [V(k * inx(z), p.floor, z), V(k * inx(z), top, z)]; }, (a, b) => g(a * (fz - bz), b * (top - p.floor))));
  add("basket sides", sidePanels, "wire");
  add("basket floor", [panel(2 * 1, cuts, null, (a, b) => g(b * (fz - bz), a * 2 * bx), (a, b) => { const z = bz + (fz - bz) * b; return V((a * 2 - 1) * inx(z), p.floor, z); })], "wire");
  add("basket front", [panel(1, 1, (a) => { const x = (a * 2 - 1) * (fx - 1); return [V(x, p.floor, fz - 1), V(x, top, fz - 1)]; }, (a, b) => g(a * 2 * fx, b * (top - p.floor)))], "wire");
  if (has("swinging back gate"))   // guess 20: the gate is only a wire panel, drawn shut. No state swings it.
    add("back gate", [panel(1, 1, (a) => { const x = (a * 2 - 1) * (bx - 1); return [V(x, p.floor, bz + 1), V(x, top, bz + 1)]; }, (a, b) => g(a * 2 * bx, b * (top - p.floor)))], "wire");
  if (has("bottom rack")) {   // guess 22: the rack spans the base frame's side rails, since the side tubes are only that low at their front ends
    const y = s["rack height"];
    add("bottom rack", [panel(1, 1, null, (a, b) => g(b * rackLen, a * 2 * p.rearX), (a, b) => V((a * 2 - 1) * (p.rearX + (p.frontX - p.rearX) * b), y, p.rearZ + rackLen * b))], "wire");
  }

  // --- Child seat --- guess 23: a solid flap 12 mm thick with two leg holes, hinged 240 mm under the rim, on the gate's inside face
  if (has("child seat")) {
    const w = (bx - r) * 2 * 0.9, h = 200, th = 12;
    const hole = { w: w * 0.28, h: h * 0.55 };
    const bar = (h - hole.h) / 2, stile = (w - 2 * hole.w) / 3;
    const strips = [   // [x center, along center, width, along]
      [0, bar / 2, w, bar], [0, h - bar / 2, w, bar],
      [-w / 2 + stile / 2, h / 2, stile, hole.h], [0, h / 2, stile, hole.h], [w / 2 - stile / 2, h / 2, stile, hole.h],
    ];
    const hingeY = p.rim - 240, hingeZ = bz + 2 + th / 2;
    const open = state === "seat open";   // guess 24: open is the flap level, reaching forward into the basket
    add("child seat", strips.map(([x, a, sw, sa]) => open ? cuboid(sw, th, sa, [x, hingeY, hingeZ + a], UV.seat) : cuboid(sw, sa, th, [x, hingeY + a, hingeZ], UV.seat)));
  }

  // --- Ad panel --- guess 25: on the front of the basket (not under the handle), three quarters of the front wide, 150 mm tall
  const adW = p.fw * 0.75, adH = 150, adY = p.rim - 40 - adH, adZ = p.front - r;
  let frontUV = [(UV.ad[0] + UV.ad[2]) / 2, (UV.ad[1] + UV.ad[3]) / 2];
  if (has("ad panel")) {
    add("ad panel", [panel(1, 1, (a) => { const x = (a - 0.5) * adW; return [V(x, adY, adZ + 3), V(x, adY + adH, adZ + 3)]; }, (a, b) => [UV.ad[0] + (UV.ad[2] - UV.ad[0]) * a, UV.ad[1] + (UV.ad[3] - UV.ad[1]) * b])]);
    add("ad panel back", [panel(1, 1, (a) => { const x = (0.5 - a) * adW; return [V(x, adY, adZ + 2), V(x, adY + adH, adZ + 2)]; }, (a, b) => at(UV.frame, a, b))]);
  }
  // guess 26: the coin lock is a 70 × 40 × 24 box hung under the middle of the handle
  const lockAt = [0, p.handleY - p.gripD / 2 - 18, p.handleZ];
  if (coinLock && detail.coinLock !== false) add("coin lock", [cuboid(70, 40, 24, lockAt, UV.lock)]);

  // --- Corner bumpers --- guess 14: a 6-sided upright drum round each front corner
  if (has("corner bumpers")) add("corner bumpers", [-1, 1].flatMap((k) => drum(p.bumperR, p.t + 16, V(k * p.frontX, p.baseY, p.frontZ), UV.bumper)));

  // --- Casters --- guess 13: a wheel, two fork plates and a top plate; the front pair adds a round swivel bearing. Gray rubber tire (the first pick).
  const snappedAt = "front right";
  if (has("caster")) for (const [end, z] of [["front", p.frontZ], ["rear", p.rearZ]]) for (const [hand, k] of [["left", -1], ["right", 1]]) {
    const where = `${end} ${hand}`;
    if (damage === "snapped" && where === snappedAt) continue;   // guess 28: snapped takes the front right caster, whole
    const x = k * (end === "front" ? p.frontX : p.rearX), R = p.casterD / 2, w = p.wheelW;
    add(`wheel ${where}`, wheel(R, w, wheelSides, V(x, R, z), face));
    const plateTop = p.baseY - p.t / 2, crown = plateTop - 5;   // underside of the frame tube
    const fork = [-1, 1].map((q) => cuboid(8, crown - R + 10, 24, [x + q * (w / 2 + 4), (crown + R - 10) / 2, z], UV.frame));
    fork.push(cuboid(p.casterHalf * 2, 5, 44, [x, crown + 2.5 - 5, z], UV.frame));
    fork.push(...(end === "front" ? drum(18, 5, V(x, plateTop - 2.5, z), UV.frame) : [cuboid(30, 5, 30, [x, plateTop - 2.5, z], UV.frame)]));
    add(`fork ${where}`, fork);
  }

  // --- Damage ---
  const all = meshes.flatMap((m) => m[1]);
  if (bent) {   // guess 27: bent caves the right side of the basket in, by 30% of its width at the middle
    const basket = new Set(["basket sides", "basket floor", "rim wire", "corner wires"]);
    for (const [name, geos] of meshes) if (basket.has(name)) for (const geo of geos) {
      const P = geo.attributes.position;
      for (let i = 0; i < P.count; i++) {
        const x = P.getX(i) * 1000, z = P.getZ(i) * 1000;
        if (x <= 0) continue;
        const along = THREE.MathUtils.clamp((z - p.back) / p.bl, 0, 1);
        P.setX(i, mm(x - 0.3 * p.bw * Math.sin(Math.PI * along) * Math.min(1, x / (p.fw / 2))));
      }
      geo.userData.redo = true;
    }
    all.filter((geo) => geo.userData.redo).forEach((geo) => (geo.userData.hard ? geo.computeVertexNormals() : finish([geo])));
  }

  // --- Texture and materials ---
  const texSize = spec.shared.classTable[cls].texture;
  const pitch = 50;   // guess 19: square wire cells 50 mm apart, on every panel and the rack
  const px = { u: ((GRID[2] - GRID[0]) * texSize) / refU, v: ((GRID[3] - GRID[1]) * texSize) / refV };   // texels per mm
  const { texture, canvas } = canvasTexture(texSize, (ctx, n) => paint(ctx, n, { s, pitch, px, refU, refV }));
  const solid = new THREE.MeshStandardMaterial({ map: texture, metalness: 0.55, roughness: 0.4, name: "plated steel, plastic and rubber" });   // guess 29: the first finish pick, plated
  const wire = new THREE.MeshStandardMaterial({ map: texture, metalness: 0.45, roughness: 0.4, alphaTest: 0.3, alphaToCoverage: true, side: THREE.DoubleSide, name: "wire panel" });
  const group = new THREE.Group();
  group.name = "shopping cart";
  for (const [name, geos, kind] of meshes) group.add(Object.assign(new THREE.Mesh(mergeAll(geos), kind === "wire" ? wire : solid), { name }));
  if (coinLock && detail.coinLock === false) group.add(marker("coin lock", lockAt.map(mm)));   // rule 1: printed on the handle instead

  if (damage === "snapped") tip(group, p);
  if (!damage) group.userData.points = paths.flatMap(([id, mesh, path, closed]) => pathPoints(id, mesh, path.map((v) => v.clone().multiplyScalar(0.001)), { closed }));

  return { group, canvas, texSize, named, material: [].concat(v.material).join(", "), sizes: s, frontUV, frontMesh: "ad panel", plan: p, wire: { pitch, px }, wheelSides };
}

// guess 28: a cart with a caster gone rocks about the line through its two nearest wheels until the bare corner meets the ground.
function tip(group, p) {
  const a = V(mm(-p.frontX), 0, mm(p.frontZ)), b = V(mm(p.rearX), 0, mm(p.rearZ));
  const axis = b.clone().sub(a).normalize();
  const turned = (angle) => new THREE.Matrix4().makeTranslation(a.x, a.y, a.z).multiply(new THREE.Matrix4().makeRotationAxis(axis, angle)).multiply(new THREE.Matrix4().makeTranslation(-a.x, -a.y, -a.z));
  const corner = V(mm(p.frontX), mm(p.baseY), mm(p.frontZ));
  const sign = corner.clone().applyMatrix4(turned(0.01)).y < corner.y ? 1 : -1;
  const lowest = (m) => {   // the lowest point away from the wheels, which only roll on the ground
    let y = Infinity; const q = V(0, 0, 0);
    for (const mesh of group.children) { if (/^(wheel|fork)/.test(mesh.name)) continue; const P = mesh.geometry.attributes.position; for (let i = 0; i < P.count; i++) y = Math.min(y, q.fromBufferAttribute(P, i).applyMatrix4(m).y); }
    return y;
  };
  let lo = 0, hi = 0.6;
  for (let i = 0; i < 40; i++) { const mid = (lo + hi) / 2; lowest(turned(sign * mid)) > 0 ? (lo = mid) : (hi = mid); }
  const m = turned(sign * lo);
  for (const mesh of group.children) mesh.geometry.applyMatrix4(m);
  const bounds = box(group), c = bounds.getCenter(V(0, 0, 0));
  for (const mesh of group.children) mesh.geometry.translate(-c.x, -bounds.min.y, -c.z);
  group.userData.tipped = +(THREE.MathUtils.radToDeg(lo)).toFixed(1);
}

// ---------- Geometry helpers ----------

const at = (rect, a, b) => [rect[0] + (rect[2] - rect[0]) * a, rect[1] + (rect[3] - rect[1]) * b];

function geometry(pos, uvs, idx) {
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

// A 6-sided tube along a path of points (mm), with mitred bends. `corner` says which way a corner of the hexagon points
// on the first piece: up, or sideways. Each straight piece is its own smoothing group.
function tube(path, radius, rect, { closed = false, corner = "up", caps = false } = {}) {
  const n = path.length, pieces = closed ? n : n - 1, sides = 6;
  const dir = (i) => path[(i + 1) % n].clone().sub(path[i % n]).normalize();
  const d0 = dir(0);
  let ref = V(0, 1, 0);
  if (Math.abs(d0.y) > 0.999) ref = V(1, 0, 0);
  const upPerp = ref.clone().addScaledVector(d0, -ref.dot(d0)).normalize();
  const u = corner === "up" || Math.abs(d0.y) > 0.999 ? upPerp : d0.clone().cross(upPerp).normalize();
  const w = d0.clone().cross(u);
  let ring = Array.from({ length: sides }, (_, j) => { const a = (j / sides) * Math.PI * 2; return path[0].clone().addScaledVector(u, radius * Math.cos(a)).addScaledVector(w, radius * Math.sin(a)); });
  const slide = (pts, d, through, normal) => pts.map((q) => q.clone().addScaledVector(d, through.clone().sub(q).dot(normal) / d.dot(normal)));
  if (closed) ring = slide(ring, d0, path[0], dir(n - 1).add(d0).normalize());
  const out = [], first = ring;
  for (let i = 0; i < pieces; i++) {
    const d = dir(i), end = path[(i + 1) % n];
    const normal = closed || i < pieces - 1 ? d.clone().add(dir(i + 1)).normalize() : d;
    const next = closed && i === pieces - 1 ? first : slide(ring, d, end, normal);
    const pos = [], uvs = [], idx = [];
    for (const [k, pts] of [ring, next].entries()) for (let j = 0; j <= sides; j++) { const q = pts[j % sides]; pos.push(mm(q.x), mm(q.y), mm(q.z)); uvs.push(...at(rect, j / sides, k)); }
    for (let j = 0; j < sides; j++) { const a = j, b = j + sides + 1; idx.push(a, a + 1, b, a + 1, b + 1, b); }
    out.push(finish([geometry(pos, uvs, idx)])[0]);
    if (caps && !closed) {
      if (i === 0) out.push(cap(ring, rect, true));
      if (i === pieces - 1) out.push(cap(next, rect, false));
    }
    ring = next;
  }
  return out;
}

// A path with each corner curved round `R` (recipe: bends), at most 30 degrees a piece, never less than one piece. A closed path
// curves every corner. A corner of under a degree stays; a curve too big for its two straight runs is shrunk to fit half of each.
function rounded(path, R, closed = false) {
  const n = path.length, out = [];
  for (let i = 0; i < n; i++) {
    if (!closed && (i === 0 || i === n - 1)) { out.push(path[i]); continue; }
    const a = path[(i - 1 + n) % n], b = path[i], c = path[(i + 1) % n];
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
  return out;
}

function cap(ring, rect, reverse) {
  const pos = [], uvs = [], idx = [];
  ring.forEach((q, j) => { pos.push(mm(q.x), mm(q.y), mm(q.z)); uvs.push(...at(rect, 0.5 + 0.4 * Math.cos((j / ring.length) * 6.283), 0.5 + 0.4 * Math.sin((j / ring.length) * 6.283))); });
  for (let i = 1; i < ring.length - 1; i++) reverse ? idx.push(0, i + 1, i) : idx.push(0, i, i + 1);
  return Object.assign(geometry(pos, uvs, idx), { userData: { hard: true } });
}

// An upright 6-sided drum with both ends, centered on c, a corner toward +Z.
function drum(radius, height, c, rect) {
  const y0 = -height / 2, y1 = height / 2;
  return [[[0, y0], [radius, y0]], [[radius, y0], [radius, y1]], [[radius, y1], [0, y1]]].map((profile) => {
    const g = spin(profile.map(([r, y]) => [mm(r), mm(y)]), 6, { rect });
    g.translate(mm(c.x), mm(c.y), mm(c.z));
    return finish([g])[0];
  });
}

// A wheel on an axle along X, a corner at the bottom.
function wheel(R, w, sides, c, polar = WHEEL) {
  const face = { polar };
  return [[[[0, 0], [R, 0]], face], [[[R, 0], [R, w]], { rect: UV.tread }], [[[R, w], [0, w]], face]].map(([profile, uv]) => {
    const g = spin(profile.map(([r, y]) => [mm(r), mm(y)]), sides, uv);
    g.rotateZ(Math.PI / 2);
    g.translate(mm(c.x + w / 2), mm(c.y), mm(c.z));
    return finish([g])[0];
  });
}

function cuboid(w, h, d, [x, y, z], rect) {
  const g = new THREE.BoxGeometry(mm(w), mm(h), mm(d));
  const uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, ...at(rect, uv.getX(i), uv.getY(i)));
  g.translate(mm(x), mm(y), mm(z));
  g.userData.hard = true;
  return g;
}

// A flat sheet of na by nb quads. `edge(a)` gives the two ends of the line at a (b runs between them), or `point(a, b)` gives each vertex.
function panel(na, nb, edge, uv, point) {
  const pos = [], uvs = [], idx = [];
  for (let i = 0; i <= na; i++) for (let j = 0; j <= nb; j++) {
    const a = i / na, b = j / nb;
    const q = point ? point(a, b) : edge(a)[0].clone().lerp(edge(a)[1], b);
    pos.push(mm(q.x), mm(q.y), mm(q.z)); uvs.push(...uv(a, b));
  }
  const k = (i, j) => i * (nb + 1) + j;
  for (let i = 0; i < na; i++) for (let j = 0; j < nb; j++) idx.push(k(i, j), k(i + 1, j), k(i, j + 1), k(i + 1, j), k(i + 1, j + 1), k(i, j + 1));
  return geometry(pos, uvs, idx);
}

function mergeAll(geos) {
  const pos = [], nor = [], uv = [], idx = [];
  for (const g of geos) {
    const base = pos.length / 3;
    pos.push(...g.attributes.position.array); nor.push(...g.attributes.normal.array); uv.push(...g.attributes.uv.array);
    idx.push(...Array.from(g.index.array, (i) => i + base));
  }
  const m = new THREE.BufferGeometry();
  m.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  m.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  m.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  m.setIndex(idx);
  return m;
}

// ---------- Texture ----------
// guess 30: tints and label art are placeholders. The basket has no tint zone of its own, so it takes the frame's.
function paint(ctx, n, { s, pitch, px, refU, refV }) {
  const frame = "#c3c7cc";
  const fill = (rect, color) => { ctx.fillStyle = color; ctx.fillRect((rect[0] - 0.006) * n, (rect[1] - 0.012) * n, (rect[2] - rect[0] + 0.012) * n, (rect[3] - rect[1] + 0.024) * n); };
  fill(UV.frame, frame); fill(UV.grip, "#a8332a"); fill(UV.seat, "#a8332a"); fill(UV.bumper, "#2c2c2f");
  fill(UV.tread, "#6d6e72"); fill(UV.lock, "#3a3b40"); fill(UV.broken, "#6b625a");
  const disc = (r, color) => { ctx.fillStyle = color; ctx.beginPath(); ctx.arc(WHEEL[0] * n, WHEEL[1] * n, r * n, 0, 7); ctx.fill(); };
  disc(WHEEL[2] * 1.15, "#6d6e72"); disc(WHEEL[2] * 0.55, "#cfd1d4"); disc(WHEEL[2] * 0.15, "#55565a");
  // The wire grid: only the wires are opaque
  const x0 = GRID[0] * n, y0 = GRID[1] * n;
  ctx.save(); ctx.beginPath(); ctx.rect(x0, y0, (GRID[2] - GRID[0]) * n, (GRID[3] - GRID[1]) * n); ctx.clip();
  ctx.fillStyle = frame;
  const ww = Math.max(1, Math.round(s.wire * px.u)), wh = Math.max(1, Math.round(s.wire * px.v));
  for (let a = 0; a <= refU; a += pitch) ctx.fillRect(Math.round(x0 + a * px.u - ww / 2), y0, ww, (GRID[3] - GRID[1]) * n);
  for (let b = 0; b <= refV; b += pitch) ctx.fillRect(x0, Math.round(y0 + b * px.v - wh / 2), (GRID[2] - GRID[0]) * n, wh);
  ctx.restore();
  // The ad panel: letters 40 mm tall at the standard cart's size, over the map's 25 mm for reading at 2 m
  const [u0, v0, u1, v1] = UV.ad;
  fill(UV.ad, "#e9e4d6");
  ctx.fillStyle = "#1f4f8a"; ctx.fillRect(u0 * n, v0 * n, (u1 - u0) * n, (v1 - v0) * n * 0.2);
  const adPxMM = ((v1 - v0) * n) / 150;
  ctx.fillStyle = "#a8332a"; ctx.font = `800 ${Math.round(44 * adPxMM * 1.35)}px sans-serif`;
  upright(ctx, "PROBE", ((u0 + u1) / 2) * n, (v0 + (v1 - v0) * 0.62) * n);
}

// ---------- Measuring ----------

// Sizes read back from the mesh. The wire is only in the texture, so it is read from the texture's pixels.
export function measure(model) {
  const { group, canvas, texSize: n, wire, wheelSides } = model;
  const P = (re) => points(group, (o) => re.test(o.name));
  const span = (list, k) => (Math.max(...list.map((q) => q[k])) - Math.min(...list.map((q) => q[k]))) * 1000;
  const max = (list, k) => Math.max(...list.map((q) => q[k])), min = (list, k) => Math.min(...list.map((q) => q[k]));
  const all = P(/./), rim = P(/^rim wire$/), bar = P(/^handle bar$/), floor = P(/^basket floor$/);
  const rear = P(/^(wheel|fork) rear/), front = P(/^wheel front/), back = P(/^wheel rear/), rack = P(/^bottom rack$/), w1 = P(/^wheel front left$/);
  const dia = (corners, sides = 6) => ({ corners, flats: corners * Math.cos(Math.PI / sides) });
  const out = {};
  out.length = { value: span(all, "z") };
  out.width = { value: span(rear, "x"), part: "across the rear casters" };
  out["overall width"] = { value: +span(all, "x").toFixed(1), part: `widest point of the model: ${span(all, "x").toFixed(1)} mm` };
  out.height = { value: max(all, "y") * 1000 };
  out["handle width"] = { value: span(bar, "x") };
  out["basket length"] = { value: span(rim, "z"), part: "outside the rim wire" };
  out["basket width"] = { value: span(rim, "x"), part: "outside the rim wire, at the back" };
  out["basket depth"] = { value: (max(rim, "y") - min(floor, "y")) * 1000, part: "rim top to floor panel" };
  out["caster diameter"] = dia(span(w1, "y"), wheelSides);
  out.tube = dia(span(bar, "y"));
  const backBar = rim.filter((q) => q.z < min(rim, "z") + 0.0105 && Math.abs(q.x) > 0.05);
  out["rim wire"] = dia(span(backBar, "z"));
  // the wire: the opaque run across one vertical wire in the grid region, on a row between two horizontal wires
  const y = Math.round(n - (GRID[1] * n + 1.5 * wire.pitch * wire.px.v));
  const row = canvas.getContext("2d").getImageData(0, y, n, 1).data;
  let i = Math.round(GRID[0] * n + 0.5 * wire.pitch * wire.px.u);
  while (i < n && row[i * 4 + 3] < 128) i++;
  let j = i; while (j < n && row[j * 4 + 3] >= 128) j++;
  out.wire = { value: (j - i) / wire.px.u, part: "texture only" };
  out.wheelbase = { value: ((min(front, "z") + max(front, "z")) / 2 - (min(back, "z") + max(back, "z")) / 2) * 1000 };
  out["rim height"] = { value: max(rim, "y") * 1000 };
  if (rack.length) out["rack height"] = { value: min(rack, "y") * 1000 };
  const nose = rim.filter((q) => q.z > max(rim, "z") - 0.012);
  out["front taper"] = { value: span(nose, "x"), part: "basket width at the front" };
  return out;
}

// ---------- Range corners ----------

export function fits(spec, picks) {
  const { sizes: s } = resolve(spec.facts, null, picks);
  const p = plan(s), problems = [];
  if (p.front > p.L / 2 + 0.1 || p.back < p.handleZ + p.gripD / 2) problems.push("no room behind the basket for the handle: the basket is nearly as long as the cart, or longer");
  if (p.bw / 2 > s["handle width"] / 2 - p.t) problems.push("the basket is wider than the gap between the side tubes at the handle");
  if (p.floor - p.t - 1 < p.baseY + p.t / 2) problems.push("no room for the side tubes between the basket floor and the base frame");
  if (s["rack height"] < p.casterD) problems.push("the bottom rack is lower than the top of the casters");
  const gap = ((p.bw - p.fw) * s["nest step"]) / p.bl / 2;   // how far inside the next cart's side a nested side lands, at one nest step
  if (gap < p.rw) problems.push("a nested basket's rim wire lands in the outer basket's rim wire at one nest step");
  return problems;
}

// Named parts, by the layout's lines and the part phrases. A wheel and its fork are one caster, numbered from the front left.
const PART_OF = (n) => {
  let m;
  if ((m = /^(?:wheel|fork) (.+)$/.exec(n))) return ["caster", m[1]];
  return ({ "handle bar": "handle", "rim wire": "basket edges", "corner wires": "basket edges", "basket sides": "basket", "basket floor": "basket",
    "basket front": "basket", "back gate": "swinging back gate", "ad panel back": "ad panel" })[n] ?? n;
};

export function build(spec, options) {
  const model = buildModel(spec, options);
  nameParts(model.group, PART_OF);
  return model;
}
