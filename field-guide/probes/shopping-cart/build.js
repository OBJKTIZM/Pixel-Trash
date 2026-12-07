// Probe: shopping cart, second round. Builds every variant, state and two damages from spec.json (draft 0.3, format 7), and
// measures them back. Built only from the spec, the shared lists, the map (parts 3 and 6), the template and the tube frame recipe.
// Each "guess N" is explained in report.md; step guesses are marked "step guess:".
// Axes: +Z is the direction of travel, +Y up. All numbers in this file are mm until a geometry is made.
import { THREE, mm, resolve, spin, finish, points, box, canvasTexture, upright, nameParts, pathPoints, detailAt, marker } from "../tools/probe.js";

export const damages = ["bent", "snapped"];
export const showcase = ["standard cart", "compact cart", "large cart", "european trolley"];

// Picks and switches when the browser sends none. The template: a pick's default is its first option, and a switch starts off.
export const options = { "caster wheel": "gray rubber tire", finish: "plated", "ad panel": "on the handle", "bottom rack": false };

// Triangle steps, in the shared lists' order. The casters are the cart's main round parts and a must-have (rule 6, agreed), built
// on the class's lowest count, so they only go up. Tubes and wires are on 6 sides already (rule 3), the panels are single faces
// (rule 4).
export const ladder = {
  down: [
    { rule: 1, what: "the coin lock moves into the texture, printed over the handle", set: { coinLock: false } },   // step guess: an 80 mm box is a small part
    { rule: 2, what: "each bend of the side tubes, rim wires and gate frame goes to one piece", set: { bends: "one" } },
    { rule: 5, what: "the caster wheels' beveled edges become hard edges", set: { hard: true } },
  ],
  up: [
    { rule: 6, what: "the caster wheels get the class's top count of sides", set: { wheelSides: "top" } },
    { rule: 2, what: "each bend of the side tubes, rim wires and gate frame gets a ring each side of its middle", set: { bends: "more" } },
  ],
};

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const X = V(1, 0, 0), Y = V(0, 1, 0), Z = V(0, 0, 1);
const HEX = Math.cos(Math.PI / 6);   // a 6-sided tube: across the flats is this share of across the corners

// ---------- The texture layout ----------
// The recipe: see-through patterns get the top half; tubes, panels, wheels and small parts share the bottom half.
const GRID = [0.004, 0.52, 0.49, 0.996], GATE = [0.51, 0.52, 0.996, 0.996];
const UV = {
  frame: [0.01, 0.02, 0.17, 0.24], grip: [0.19, 0.02, 0.27, 0.24], seat: [0.29, 0.02, 0.41, 0.24], bumper: [0.43, 0.02, 0.49, 0.24],
  tread: [0.51, 0.02, 0.53, 0.24], lock: [0.55, 0.02, 0.57, 0.24], broken: [0.55, 0.27, 0.57, 0.31], ad: [0.6, 0.02, 0.99, 0.24],
};
const WHEEL = [0.535, 0.4, 0.07];   // polar: the caster wheel's face
export const brokenSpot = UV.broken;

// ---------- Layout: every position, from the sizes ----------

const CASTER = 127;   // the shared caster's default (shared lists); the spec: "the casters are the shared caster at its default size"
const GAP = 10;       // guess 7: "just" in front of, behind or clear of: 10 mm

function plan(s, bendsMode) {
  const t = s.tube, rw = s["rim wire"], L = s.length, W = s.width, H = s.height, r = t / 2;
  const Dc = CASTER, cTall = 1.3 * Dc, wheelW = Dc / 4, trail = Dc / 4, plateW = 0.7 * Dc;   // the recipe's caster
  const gripR = 1.2 * r;                                   // the recipe: a grip is a fifth thicker than its tube
  const handleY = H - gripR, handleZ = -L / 2 + gripR * HEX;   // the spec: height to the grip's top, length from the grip's back
  // guess 14: the bumpers reach 5 mm past the front casters. The recipe's top plate (0.7 Dc), centred on the stem, reaches further
  // forward than a swiveling wheel trailing behind it (recipe), so the bumpers go 5 mm past the plate.
  const zFS = L / 2 - 5 - Math.max(plateW / 2, Dc / 2 - trail);
  const zFW = zFS - trail, zBW = zFW - s.wheelbase, zBS = zBW;   // guess 11: the wheelbase is axle to axle; the back pair is fixed
  const runY = cTall + r;                                  // the bottom runs sit on the casters' top plates
  const hw = s["handle width"], xH = hw / 2 - r;            // guess 9: the handle's ends are flush with the uprights' outsides
  // the spec: width across the side tubes' outsides at the back.
  // guess 31: "at the back" is at the bottom runs' height. The back corner is a bend (recipe), and its curve cuts inside the
  // sharp corner, so the corner point moves out until the curved tube's outside reaches the width there (for this step's pieces).
  const xF = s["base front width"] / 2, xB0 = W / 2 - r * HEX;
  let xB = xB0;
  for (let i = 0; i < 4; i++) {
    const curve = rounded([V(xF, runY, zFS), V(xB, runY, zBS), V(xH, handleY, handleZ)], 2 * t, bendsMode);
    xB += xB0 - Math.max(...curve.filter((q) => q.y <= runY + r).map((q) => q.x));   // at the runs' height: the uprights lean out above
  }
  const runX = (z) => xB + ((xF - xB) * (z - zBS)) / (zFS - zBS);
  const upAt = (y) => { const f = (y - runY) / (handleY - runY); return { x: xB + (xH - xB) * f, z: zBS + (handleZ - zBS) * f }; };
  // The basket: sizes outside the rim wire; its back hangs straight down (a gate hanging shut), just in front of the uprights
  const rim = s["rim height"], depth = s["basket depth"], bl = s["basket length"], bw = s["basket width"], fw = s["front width"];
  const floorB = rim - depth, floorF = floorB + s["floor rise"];
  const zb = Math.max(upAt(floorB).z, upAt(rim).z) + r + GAP, zf = zb + bl;   // guess 4: the back's outside, 10 mm in front of the uprights
  const out = rw / 2 * HEX;                                // a wire's outside, past its middle line (flats outward)
  const yR = rim - rw / 2;                                 // the rim wire's middle line (a corner on top)
  const xb = bw / 2 - out, xf = fw / 2 - out, zb1 = zb + out, zf1 = zf - out;
  const sideX = (z) => xb + ((xf - xb) * (z - zb1)) / (zf1 - zb1);
  const floorY = (z) => floorB + ((floorF - floorB) * (z - zb1)) / (zf1 - zb1);
  // The back gate: its own rim wire frame just inside the basket's corners, its top just under the rim wire it hangs from
  const xg = xb - rw, yGt = yR - rw, yGb = floorB + rw / 2;
  const hingeY = rim - s["seat hinge drop"], flapD = s["seat flap depth"], flapT = 12;   // guess 23: the flap is 12 mm thick
  // The bottom rack: held at its back near the bends, to just behind the front casters, a tube's thickness over the runs at its back
  const slope = s["floor rise"] / bl;
  const rackZb = zBS + 2 * t + GAP, rackZf = zFW - Dc / 2 - GAP;   // guess 22: clear of the back bend's curve, and of the front wheels
  const rackY = (z) => runY + r + t + rw / 2 + slope * (z - rackZb);
  return { t, r, rw, L, W, H, Dc, cTall, wheelW, trail, plateW, gripR, handleY, handleZ, zFS, zFW, zBW, zBS, runY, xF, xB, hw, xH, runX, upAt,
    rim, depth, bl, bw, fw, floorB, floorF, zb, zf, out, yR, xb, xf, zb1, zf1, sideX, floorY, xg, yGt, yGb, hingeY, flapD, flapT, slope, rackZb, rackZf, rackY };
}

// ---------- Build ----------

function buildModel(spec, { variant, state, damage = null, sizes: given = {}, picks: chosen = {}, switches: flipped = {}, step = 0, skip = [], nested = false }) {
  const detail = damage ? {} : detailAt(ladder, step, skip);   // a damaged build keeps the model as built
  const facts = spec.facts;
  const v = resolve(facts, variant, given, { picks: chosen, switches: flipped });
  state ??= v.states[0];
  const s = v.sizes, p = plan(s, detail.bends);
  const o = { ...options, ...v.picks };
  const named = [];
  const cls = spec.classes[variant]?.class ?? "medium";
  const has = (name) => v.loose.includes(name) || v.fixed.includes(name);
  const rackOn = v.switches.includes("bottom rack") && (flipped["bottom rack"] ?? options["bottom rack"]) === true;   // a switch starts off
  const builtSides = spec.shared.classTable[cls].sides[0];   // guess 15: the class's lowest count for the casters (and the recipe's 12)
  const wheelSides = detail.wheelSides === "top" ? spec.shared.classTable[cls].sides.at(-1) : builtSides;
  // step guess: with more sides, the wheel's face print shrinks to fit inside the one as built, so it uses no new texels
  const face = [WHEEL[0], WHEEL[1], WHEEL[2] * (wheelSides > builtSides ? Math.cos(Math.PI / builtSides) : 1)];
  const bends = (path, R, closed = false) => rounded(path, R, detail.bends, closed);   // the recipe: round twice the thickness

  const meshes = [];   // [name, geometries, "solid" or "wire"]
  const add = (name, geos, kind = "solid") => meshes.push([name, [].concat(geos), kind]);
  const markers = [];
  const bent = damage === "bent", yk = (p.floorB + p.rim) / 2;   // guess 27: the kink is halfway up the basket
  const paths = [];   // for outline editing (map part 6): [id, mesh, path in mm, closed]

  // --- The frame: side tubes (bottom run and upright in one), the base front, the handle ---
  for (const [hand, k] of [["left", -1], ["right", 1]]) {
    const ext = bent && k > 0 ? [V(k * p.upAt(yk).x, yk, p.upAt(yk).z)] : [];   // bent: a ring where the kink goes
    const path = [V(k * p.xF, p.runY, p.zFS), V(k * p.xB, p.runY, p.zBS), ...ext, V(k * p.xH, p.handleY, p.handleZ)];
    paths.push([`side tube ${hand}`, `side tube ${hand}`, path.filter((q) => !ext.includes(q))]);
    add(`side tube ${hand}`, sweep(bends(path, 2 * p.t), hex(p.r), Y, UV.frame));
  }
  const baseFront = [V(-p.xF, p.runY, p.zFS), V(p.xF, p.runY, p.zFS)];
  paths.push(["base front", "base front", baseFront]);
  add("base front", sweep(baseFront, hex(p.r), Y, UV.frame));
  const handle = [V(-p.hw / 2, p.handleY, p.handleZ), V(p.hw / 2, p.handleY, p.handleZ)];
  paths.push(["handle", "handle bar", handle]);
  add("handle bar", sweep(handle, hex(p.r), Y, UV.frame));
  if (has("handle grip")) add("handle grip", sweep([V(-p.hw / 2 + p.t, p.handleY, p.handleZ), V(p.hw / 2 - p.t, p.handleY, p.handleZ)], hex(p.gripR), Y, UV.grip));   // guess 9: between the uprights

  // --- The basket: rim wire round the top and down each corner, panels in the wires' middle plane (recipe) ---
  const rimPath = [V(-p.xb, p.yR, p.zb1), V(p.xb, p.yR, p.zb1), V(p.xf, p.yR, p.zf1), V(-p.xf, p.yR, p.zf1)];
  paths.push(["rim wire", "rim wire", rimPath, true]);
  add("rim wire", sweep(bends(rimPath, 2 * p.rw, true), hex(p.rw / 2), Y, UV.frame, { closed: true }));
  const corners = [[-p.xb, p.zb1, p.floorB], [p.xb, p.zb1, p.floorB], [p.xf, p.zf1, p.floorF], [-p.xf, p.zf1, p.floorF]];
  add("corner wires", corners.map(([x, z, y0], i) => {
    const path = [V(x, y0, z), ...(bent && x > 0 && i === 1 ? [V(x, yk, z)] : []), V(x, p.yR, z)];
    paths.push([`corner wire ${i + 1}`, "corner wires", [path[0], path.at(-1)]]);
    return sweep(path, hex(p.rw / 2), Z, UV.frame);   // flats to the sides, so the basket's width is outside them
  }));
  // Wire panels sample the grid at one scale, so the wire keeps its size on every panel (recipe step 8)
  const maxMM = Math.max(p.bl, p.bw, p.depth + p.rw, p.rackZf - p.rackZb + 20);
  const k = Math.min((GRID[2] - GRID[0]) / maxMM, (GRID[3] - GRID[1]) / maxMM);   // uv per mm
  const gUV = (a, b) => [GRID[0] + a * k, GRID[1] + b * k], gateUV = (a, b) => [GATE[0] + a * k, GATE[1] + b * k];
  const rows = (lo, hi) => (bent ? [lo, yk, hi] : [lo, hi]);   // bent: a crease row in the panel at the kink
  const top = p.yR - 0.5;   // the panels' top edge just under the rim wire's middle
  add("basket sides", [-1, 1].map((sx) => quad([0, 1], sx > 0 ? rows(0, 1).map((y) => (y === yk ? (yk - p.floorB) / (top - p.floorB) : y)) : [0, 1],
    (a, b) => { const z = p.zb1 + (p.zf1 - p.zb1) * a, y0 = p.floorY(z); return V(sx * p.sideX(z), y0 + (top - y0) * b, z); },
    (q) => gUV(q.z - p.zb1, q.y - p.floorB))), "wire");
  add("basket floor", [quad([0, 1], [0, 1], (a, b) => { const z = p.zb1 + (p.zf1 - p.zb1) * b; return V((2 * a - 1) * p.sideX(z), p.floorY(z), z); }, (q) => gUV(q.x + p.xb, q.z - p.zb1))], "wire");
  add("basket front", [quad([0, 1], [0, 1], (a, b) => V((2 * a - 1) * p.xf, p.floorF + (top - p.floorF) * b, p.zf1), (q) => gUV(q.x + p.xf, q.y - p.floorF))], "wire");
  const frontUV = gUV(p.xf, (top - p.floorF) / 2);   // the front panel's middle: the cart's front (map part 3)
  // Brackets from the uprights to the basket's back corners, at the rim and the floor. guess 4a: flat bars, as the recipe makes them.
  add("basket brackets", [-1, 1].flatMap((sx) => [p.yR - p.rw, p.floorB + 20].map((y) => { const u = p.upAt(y); return sweep([V(sx * u.x, y, u.z), V(sx * p.xb, y, p.zb1)], bar(p.t, p.t / 5), Y, UV.frame); })));

  // --- The back gate: a wire panel in its own rim wire frame, hanging shut from the rim wire along the back ---
  const gate = [];
  const gatePath = [V(-p.xg, p.yGt, p.zb1), V(p.xg, p.yGt, p.zb1), V(p.xg, p.yGb, p.zb1), V(-p.xg, p.yGb, p.zb1)];
  paths.push(["back gate", "back gate", gatePath, true]);
  gate.push(sweep(bends(gatePath, 2 * p.rw, true), hex(p.rw / 2), Z, UV.frame, { closed: true }));
  add("back gate", gate);
  add("back gate panel", [quad([0, 1], [0, 1], (a, b) => V((2 * a - 1) * (p.xg - 0.5), p.yGb + (p.yGt - p.yGb) * b, p.zb1), (q) => gateUV(q.x + p.xg, q.y - p.yGb))], "wire");
  // The leg holes: openings in the gate's wire, printed (map part 3), so each leaves a marker. guess 23a: each a quarter of the gate
  // wide and 100 mm tall, from 10 mm over the seat's hinge, either side of the middle.
  const holes = [-1, 1].map((sx) => ({ x: sx * 0.22 * 2 * p.xg, w: 0.25 * 2 * p.xg, y0: p.hingeY + 10, h: 100 }));
  if (has("leg holes")) holes.forEach((h, i) => markers.push([`leg holes ${i ? "right" : "left"}`, V(h.x, h.y0 + h.h / 2, p.zb1), "back gate"]));

  // --- The child seat: a plastic flap hinged across the gate's inside face; folded up it covers the leg holes, open it turns down
  // level into the basket by the seat swing ---
  if (has("child seat")) {
    const w = 0.9 * 2 * (p.xg - p.rw), zh = p.zb1 + p.rw / 2 + 1;   // guess 23: 90% of the gate's inside width, on its inside face
    const swing = state === "seat open" ? s["seat swing"] ?? 90 : 0;
    const flap = cuboid(w, p.flapD, p.flapT, [0, p.hingeY + p.flapD / 2, zh + p.flapT / 2], UV.seat);
    turnAbout(flap, p.hingeY, zh + p.flapT, swing);   // about the hinge at its inner bottom edge
    add("child seat", [flap]);
  }

  // --- The ad panel: half the front width across, half as tall, where the pick puts it ---
  const adW = p.fw / 2, adH = adW / 2, adT = 8;   // guess 25: 8 mm thick
  if (has("ad panel")) {
    const onHandle = /handle/.test(o["ad panel"]);   // guess 25a: on the handle it hangs under the bar's middle; on the front, near the rim
    const at = onHandle ? [0, p.handleY - p.gripR - 2 - adH / 2, p.handleZ] : [0, p.yR - p.rw - 30 - adH / 2, p.zf1 + p.rw / 2 + adT / 2 + 1];
    add("ad panel", [cuboid(adW, adH, adT, at, UV.ad)]);
  }
  // The coin lock (the European's own loose part): a box on the handle's middle, half as tall and as deep as it is wide.
  // guess 26: on the handle's front, toward the basket, so it doesn't change the height
  const lockW = s["coin lock width"] ?? 80, lockAt = V(0, p.handleY, p.handleZ + p.gripR + lockW / 4);
  if (has("coin lock")) {
    if (detail.coinLock === false) markers.push(["coin lock", lockAt, "handle bar"]);
    else add("coin lock", [cuboid(lockW, lockW / 2, lockW / 2, lockAt.toArray(), UV.lock)]);
  }

  // --- Corner bumpers: a plastic cap on the front of each front corner, no wider than the tube, just past the front wheels ---
  if (has("corner bumpers")) for (const [hand, sx] of [["left", -1], ["right", 1]]) add(`corner bumper ${hand}`, sweep([V(sx * p.xF, p.runY, p.zFS), V(sx * p.xF, p.runY, p.L / 2)], hex(p.r), Y, UV.bumper));

  // --- The bottom rack (a switch): a see-through tray in its own rim wire ---
  if (rackOn) {
    const zs = [p.rackZb, p.rackZf], xr = (z) => p.runX(z);
    const rackPath = [V(-xr(zs[0]), p.rackY(zs[0]), zs[0]), V(xr(zs[0]), p.rackY(zs[0]), zs[0]), V(xr(zs[1]), p.rackY(zs[1]), zs[1]), V(-xr(zs[1]), p.rackY(zs[1]), zs[1])];
    paths.push(["bottom rack", "bottom rack", rackPath, true]);
    add("bottom rack", [sweep(bends(rackPath, 2 * p.rw, true), hex(p.rw / 2), Y, UV.frame, { closed: true }),
      ...[-1, 1].map((sx) => sweep([V(sx * p.xB, p.runY + p.r, p.zBS + p.t), V(sx * xr(zs[0]), p.rackY(zs[0]), zs[0])], bar(p.t, p.t / 5), X, UV.frame))]);
    add("bottom rack panel", [quad([0, 1], [0, 1], (a, b) => { const z = zs[0] + (zs[1] - zs[0]) * b; return V((2 * a - 1) * (xr(z) - 0.5), p.rackY(z), z); }, (q) => gUV(q.x + p.xB, q.z - zs[0]))], "wire");
  }

  // --- Casters: the shared caster, the recipe's shape. Front pair swivel, trailing a quarter of their diameter; back pair fixed. ---
  // guess 13: plate and fork plates 5 mm (the recipe's flat bar), a round bearing under a swiveling caster's plate, a 4 mm bevel.
  if (has("caster")) for (const [end, stem, axle] of [["front", p.zFS, p.zFW], ["rear", p.zBS, p.zBW]]) for (const [hand, sx] of [["left", -1], ["right", 1]]) {
    if (damage === "snapped" && end === "rear" && hand === "right") continue;   // the spec: snapped breaks off the back caster on the hero side (guess 27: +X)
    const x = sx * (end === "front" ? p.xF : p.xB), R = p.Dc / 2, h = p.wheelW / 2;
    add(`caster wheel ${end} ${hand}`, wheel(R, h, wheelSides, V(x, R, axle), face, detail.hard ? 0 : 4));
    const forkTop = p.cTall - 5 - (end === "front" ? 8 : 0), forkLen = forkTop - (R - 15), zMid = (stem + axle) / 2, zLen = Math.abs(stem - axle) + p.t;
    const fork = [cuboid(p.plateW, 5, p.plateW, [x, p.cTall - 2.5, stem], UV.frame), ...[-1, 1].map((q) => cuboid(p.t / 5, forkLen, zLen, [x + q * (h + 1 + p.t / 10), forkTop - forkLen / 2, zMid], UV.frame))];
    if (end === "front") fork.push(...drum(0.2 * p.Dc, 8, V(x, p.cTall - 9, stem), UV.frame));
    add(`caster fork ${end} ${hand}`, fork);
  }

  // --- Damage ---
  if (bent) {   // the spec: one sharp kink in the upright on the hero side (+X), the basket's side panel creasing with it. Shared lists: about 30°.
    const piv = { x: mm(p.upAt(yk).x) }, py = mm(yk), turn = -THREE.MathUtils.degToRad(30);   // guess 27: it kinks outward, seen face-on from the hero angle
    for (const [name, geos] of meshes) {
      if (/caster|bumper|base front/.test(name)) continue;
      for (const g of geos) {
        const P = g.attributes.position;
        for (let i = 0; i < P.count; i++) {
          const x = P.getX(i), y = P.getY(i), w = THREE.MathUtils.clamp(x / piv.x, 0, 1) ** 2;
          if (y <= py || w === 0) continue;
          const a = turn * w, dx = x - piv.x, dy = y - py;
          P.setX(i, piv.x + dx * Math.cos(a) - dy * Math.sin(a)); P.setY(i, py + dx * Math.sin(a) + dy * Math.cos(a));
        }
        g.computeVertexNormals();
      }
    }
  }
  // A probe extra, not a spec state: the gate swung up by the gate swing, as when the next cart nests (with the seat folded on it)
  if (nested) for (const [name, geos] of meshes) if (/^(back gate|child seat)/.test(name)) for (const g of geos) turnAbout(g, p.yR, p.zb1, -(s["gate swing"] ?? 100));

  // --- Texture and materials ---
  const texSize = spec.shared.classTable[cls].texture;
  const pitch = 8 * s.wire;   // the recipe: a wire grid's openings about eight wires across
  const tints = facts.tints || {}, firstOf = (key) => String(tints[key] ?? "").split(/,\s*(?:or\s+)?|\s+or\s+/)[0].trim();
  const look = { frame: firstOf("frame and basket"), grip: firstOf("handle grip"), seat: firstOf("child seat"), bumpers: firstOf("bumpers"), wheel: o["caster wheel"] };
  const { texture, canvas } = canvasTexture(texSize, (ctx, n) => paint(ctx, n, { s, p, k, pitch, holes, look, maxMM }));
  const plated = /plated/.test(o.finish);   // guess 29: one material; the finish changes only its shine
  const solid = new THREE.MeshStandardMaterial({ map: texture, metalness: plated ? 0.55 : 0.2, roughness: 0.4, name: [].concat(v.material).join(", ") });
  const wire = new THREE.MeshStandardMaterial({ map: texture, metalness: plated ? 0.45 : 0.2, roughness: 0.4, alphaTest: 0.3, alphaToCoverage: true, side: THREE.DoubleSide, name: "wire panels" });
  const group = new THREE.Group();
  group.name = "shopping cart";
  for (const [name, geos, kind] of meshes) group.add(Object.assign(new THREE.Mesh(mergeAll(geos), kind === "wire" ? wire : solid), { name }));
  for (const [name, at, on] of markers) group.add(marker(name, at.toArray().map(mm), on));   // `on` is a mesh name until nameParts
  if (damage === "snapped") tip(group, p);
  if (!damage && !nested) group.userData.points = paths.flatMap(([id, mesh, path, closed]) => pathPoints(id, mesh, path.map((q) => q.clone().multiplyScalar(0.001)), { closed }));
  return { group, canvas, texSize, named, material: [].concat(v.material).join(", "), sizes: s, state, frontUV, frontMesh: "basket front", plan: p, wire: { pitch, k }, wheelSides, rackOn };
}

// The spec: snapped breaks off the back caster on the hero side, so the cart tips onto that corner. It rocks about the line through
// the front right and back left wheels until something other than a wheel meets the ground.
function tip(group, p) {
  const a = V(mm(p.xF), 0, mm(p.zFW)), b = V(mm(-p.xB), 0, mm(p.zBW));
  const axis = b.clone().sub(a).normalize();
  const turned = (angle) => new THREE.Matrix4().makeTranslation(a.x, a.y, a.z).multiply(new THREE.Matrix4().makeRotationAxis(axis, angle)).multiply(new THREE.Matrix4().makeTranslation(-a.x, -a.y, -a.z));
  const corner = V(mm(p.xB), mm(p.runY), mm(p.zBS));
  const sign = corner.clone().applyMatrix4(turned(0.01)).y < corner.y ? 1 : -1;
  const lowest = (m) => {
    let y = Infinity; const q = V(0, 0, 0);
    for (const mesh of group.children) { if (!mesh.isMesh || /^caster/.test(mesh.name)) continue; const P = mesh.geometry.attributes.position; for (let i = 0; i < P.count; i++) y = Math.min(y, q.fromBufferAttribute(P, i).applyMatrix4(m).y); }
    return y;
  };
  let lo = 0, hi = 0.6;
  for (let i = 0; i < 40; i++) { const mid = (lo + hi) / 2; lowest(turned(sign * mid)) > 0 ? (lo = mid) : (hi = mid); }
  const m = turned(sign * lo);
  for (const mesh of group.children) mesh.isMesh ? mesh.geometry.applyMatrix4(m) : mesh.applyMatrix4(m);
  const bounds = box(group), c = bounds.getCenter(V(0, 0, 0)), shift = new THREE.Matrix4().makeTranslation(-c.x, -bounds.min.y, -c.z);
  for (const mesh of group.children) mesh.isMesh ? mesh.geometry.applyMatrix4(shift) : mesh.applyMatrix4(shift);
  group.userData.tipped = +THREE.MathUtils.radToDeg(lo).toFixed(1);
}

// ---------- Geometry helpers (all in mm in, metres out) ----------

const at = (rect, a, b) => [rect[0] + (rect[2] - rect[0]) * a, rect[1] + (rect[3] - rect[1]) * b];
const hex = (r) => Array.from({ length: 6 }, (_, k) => [r * Math.cos((k * Math.PI) / 3), r * Math.sin((k * Math.PI) / 3)]);   // corners on ±side
const bar = (w, t) => [[-w / 2, -t / 2], [w / 2, -t / 2], [w / 2, t / 2], [-w / 2, t / 2]];

function geometry(pos, uvs, idx) {
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

// Sweeps a cross-section along a path (mm), with mitred joints, flat end caps (unless closed), and the section's first axis along
// `side` at the start. Normals are smooth round the tube.
function sweep(path, profile, side, rect, { closed = false } = {}) {
  const n = path.length, segs = closed ? n : n - 1, m = profile.length;
  const dir = (i) => path[(i + 1) % n].clone().sub(path[i % n]).normalize();
  const dirs = Array.from({ length: segs }, (_, i) => dir(i));
  const frames = [];
  let a = side.clone();
  dirs.forEach((d, i) => {
    if (i) a.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(dirs[i - 1], d));
    a = a.clone().sub(d.clone().multiplyScalar(a.dot(d))).normalize();
    frames.push([a.clone(), d.clone().cross(a)]);
  });
  const ringAt = (i) => {   // the ring at path point i, on the plane between the segments either side
    const sIn = closed ? (i - 1 + segs) % segs : Math.max(0, i - 1), sOut = closed ? i % segs : Math.min(i, segs - 1);
    const s0 = closed ? sOut : i === 0 ? 0 : sIn, d = dirs[s0], [pp, qq] = frames[s0];
    const nrm = !closed && (i === 0 || i === n - 1) ? d : dirs[sIn].clone().add(dirs[sOut]).normalize();
    return profile.map(([x, y]) => { const off = pp.clone().multiplyScalar(x).add(qq.clone().multiplyScalar(y)); return path[i % n].clone().add(off).sub(d.clone().multiplyScalar(off.dot(nrm) / d.dot(nrm))); });
  };
  const rings = Array.from({ length: closed ? n + 1 : n }, (_, i) => ringAt(i % n));
  const len = [0];
  for (let i = 1; i < rings.length; i++) len.push(len[i - 1] + path[i % n].distanceTo(path[(i - 1) % n]));
  const pos = [], uv = [], idx = [];
  rings.forEach((r, i) => { for (let k = 0; k <= m; k++) { const q = r[k % m]; pos.push(mm(q.x), mm(q.y), mm(q.z)); uv.push(...at(rect, len[i] / len.at(-1), k / m)); } });
  for (let i = 0; i < rings.length - 1; i++) for (let k = 0; k < m; k++) { const A = i * (m + 1) + k, B = A + 1, D = A + m + 1, C = D + 1; idx.push(A, B, C, A, C, D); }
  const geos = [finish([geometry(pos, uv, idx)])[0]];
  if (!closed) {
    const faces = THREE.ShapeUtils.triangulateShape(profile.map(([x, y]) => new THREE.Vector2(x, y)), []);
    for (const [end, flip] of [[0, true], [rings.length - 1, false]]) {
      const cp = [], cu = [], ci = [];
      rings[end].forEach((q, k) => { cp.push(mm(q.x), mm(q.y), mm(q.z)); cu.push(...at(rect, 0.5 + 0.4 * Math.cos((k / m) * 6.283), 0.5 + 0.4 * Math.sin((k / m) * 6.283))); });
      for (const [A, B, C] of faces) flip ? ci.push(A, C, B) : ci.push(A, B, C);
      geos.push(geometry(cp, cu, ci));
    }
  }
  return mergeAll(geos);
}

// A path with each corner curved round `R` (recipe: bends). step guess: a piece turns 30 degrees at most, so a right angle takes
// three; going down a bend is one piece (the recipe's floor), going up it gets a ring each side of its middle (two more pieces).
function rounded(path, R, bends, closed = false) {
  const n = path.length, out = [];
  for (let i = 0; i < n; i++) {
    if (!closed && (i === 0 || i === n - 1)) { out.push(path[i]); continue; }
    const a = path[(i - 1 + n) % n], b = path[i], c = path[(i + 1) % n];
    const u = b.clone().sub(a), w = c.clone().sub(b), la = u.length(), lc = w.length();
    u.normalize(); w.normalize();
    const turn = Math.acos(THREE.MathUtils.clamp(u.dot(w), -1, 1));
    if (turn < Math.PI / 180) { out.push(b); continue; }
    const pieces = bends === "one" ? 1 : Math.max(1, Math.ceil(turn / (Math.PI / 6) - 1e-9)) + (bends === "more" ? 2 : 0);
    const d = Math.min(R * Math.tan(turn / 2), la / 2, lc / 2);
    const p0 = b.clone().addScaledVector(u, -d), p1 = b.clone().addScaledVector(w, d);
    const centre = b.clone().add(w.clone().sub(u).normalize().multiplyScalar(d / Math.tan(turn / 2) / Math.cos(turn / 2)));
    const e0 = p0.clone().sub(centre), e1 = p1.clone().sub(centre);
    for (let k = 0; k <= pieces; k++) { const t = k / pieces; out.push(centre.clone().add(e0.clone().multiplyScalar(Math.sin((1 - t) * turn) / Math.sin(turn))).add(e1.clone().multiplyScalar(Math.sin(t * turn) / Math.sin(turn)))); }
  }
  return out;
}

// A flat sheet: `point(a, b)` gives each corner (a and b from 0 to 1, at the listed fractions), `uvOf(point)` its UV.
function quad(as, bs, point, uvOf) {
  const pos = [], uvs = [], idx = [];
  for (const a of as) for (const b of bs) { const q = point(a, b); pos.push(mm(q.x), mm(q.y), mm(q.z)); uvs.push(...uvOf(q)); }
  const nb = bs.length, kk = (i, j) => i * nb + j;
  for (let i = 0; i < as.length - 1; i++) for (let j = 0; j < nb - 1; j++) idx.push(kk(i, j), kk(i + 1, j), kk(i, j + 1), kk(i + 1, j), kk(i + 1, j + 1), kk(i, j + 1));
  return geometry(pos, uvs, idx);
}

// Turns a geometry about a line along x through (y, z), in degrees: positive swings what is above the line forward (+Z) and down.
function turnAbout(g, y, z, degrees) {
  const m = new THREE.Matrix4().makeTranslation(0, mm(y), mm(z)).multiply(new THREE.Matrix4().makeRotationX(THREE.MathUtils.degToRad(degrees))).multiply(new THREE.Matrix4().makeTranslation(0, -mm(y), -mm(z)));
  g.applyMatrix4(m);
}

// An upright 6-sided drum with both ends, centred on c.
function drum(radius, height, c, rect) {
  return [[[0, -height / 2], [radius, -height / 2]], [[radius, -height / 2], [radius, height / 2]], [[radius, height / 2], [0, height / 2]]].map((profile) => {
    const g = spin(profile.map(([r, y]) => [mm(r), mm(y)]), 6, { rect });
    g.translate(mm(c.x), mm(c.y), mm(c.z));
    return finish([g])[0];
  });
}

// A caster wheel on an axle along X, a corner at the bottom, its tread's edges beveled by `b` mm (0: hard edges).
function wheel(R, h, sides, c, polar, b) {
  const prof = b ? [[0, -h], [R - b, -h], [R, -h + b], [R, h - b], [R - b, h], [0, h]] : [[0, -h], [R, -h], [R, h], [0, h]];
  const parts = [];
  for (let i = 0; i < prof.length - 1; i++) {
    const seg = [prof[i], prof[i + 1]], side = seg[0][1] === seg[1][1] && (seg[0][0] === 0 || seg[1][0] === 0);
    const g = spin(seg.map(([r, y]) => [mm(r), mm(y)]), sides, side ? { polar } : { rect: UV.tread });
    g.rotateZ(-Math.PI / 2);
    g.translate(mm(c.x), mm(c.y), mm(c.z));
    parts.push(g);
  }
  return [mergeAll(finish(parts))];
}

function cuboid(w, h, d, [x, y, z], rect) {
  const g = new THREE.BoxGeometry(mm(w), mm(h), mm(d));
  const uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, ...at(rect, uv.getX(i), uv.getY(i)));
  g.translate(mm(x), mm(y), mm(z));
  return g.index ? g : g;
}

function mergeAll(geos) {
  const pos = [], nor = [], uv = [], idx = [];
  for (const g of [].concat(geos)) {
    const base = pos.length / 3;
    if (!g.attributes.normal) g.computeVertexNormals();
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
// guess 30: the spec's default tints in placeholder shades, and placeholder ad art.
function paint(ctx, n, { s, p, k, pitch, holes, look }) {
  const shade = { silver: "#c3c7cc", red: "#a8332a", gray: "#55575c" };
  const frame = shade[look.frame] ?? "#c3c7cc";
  const fill = (rect, color) => { ctx.fillStyle = color; ctx.fillRect((rect[0] - 0.006) * n, (rect[1] - 0.012) * n, (rect[2] - rect[0] + 0.012) * n, (rect[3] - rect[1] + 0.024) * n); };
  fill(UV.frame, frame); fill(UV.grip, shade[look.grip] ?? "#a8332a"); fill(UV.seat, shade[look.seat] ?? "#a8332a"); fill(UV.bumper, shade[look.bumpers] ?? "#55575c");
  const plastic = /plastic/.test(look.wheel);   // the caster wheel pick: a gray rubber tire, or a hard plastic wheel
  fill(UV.tread, plastic ? "#2e2f33" : "#6d6e72"); fill(UV.lock, "#3a3b40"); fill(UV.broken, "#6b625a");
  const disc = (r, color) => { ctx.fillStyle = color; ctx.beginPath(); ctx.arc(WHEEL[0] * n, WHEEL[1] * n, r * n, 0, 7); ctx.fill(); };
  disc(WHEEL[2] * 1.1, plastic ? "#2e2f33" : "#6d6e72"); disc(WHEEL[2] * 0.55, plastic ? "#2e2f33" : "#cfd1d4"); disc(WHEEL[2] * 0.15, "#55565a");
  // The wire grid: only the wires are opaque. One grid for the basket and rack, one for the gate with its leg holes left open.
  const px = k * n, wire = Math.max(2, s.wire * px);   // the recipe: a wire never thinner than two pixels
  const grid = (region) => {
    const x0 = region[0] * n, y0 = region[1] * n, w = (region[2] - region[0]) * n, h = (region[3] - region[1]) * n;
    ctx.save(); ctx.beginPath(); ctx.rect(x0, y0, w, h); ctx.clip();
    ctx.fillStyle = frame;
    for (let a = 0; a * px <= w + wire; a += pitch) ctx.fillRect(x0 + a * px - wire / 2, y0, wire, h);
    for (let b = 0; b * px <= h + wire; b += pitch) ctx.fillRect(x0, y0 + b * px - wire / 2, w, wire);
    ctx.restore();
  };
  grid(GRID); grid(GATE);
  for (const hole of holes) {   // the leg holes: no wire there. The gate's grid starts at its frame's left and bottom.
    const x = GATE[0] * n + (hole.x - hole.w / 2 + p.xg) * px, y = GATE[1] * n + (hole.y0 - p.yGb) * px;
    ctx.clearRect(x, y, hole.w * px, hole.h * px);
  }
  // The ad panel's art: letters about 40 mm tall at the standard cart's size, over the map's 25 mm for reading at 2 m
  const [u0, v0, u1, v1] = UV.ad;
  fill(UV.ad, "#e9e4d6");
  ctx.fillStyle = "#1f4f8a"; ctx.fillRect(u0 * n, v0 * n, (u1 - u0) * n, (v1 - v0) * n * 0.25);
  ctx.fillStyle = "#a8332a"; ctx.font = `800 ${Math.round((v1 - v0) * n * 0.45)}px sans-serif`;
  upright(ctx, "PROBE", ((u0 + u1) / 2) * n, (v0 + (v1 - v0) * 0.62) * n);
}

// ---------- Measuring ----------

// Sizes read back from the mesh. The wire is only in the texture, so it is read from the texture's pixels.
export function measure(model) {
  const { group, canvas, texSize: n, wire, wheelSides, plan: p, state } = model;
  const P = (re) => points(group, (o) => re.test(o.name));
  const span = (list, key) => (Math.max(...list.map((q) => q[key])) - Math.min(...list.map((q) => q[key]))) * 1000;
  const max = (list, key) => Math.max(...list.map((q) => q[key])) * 1000, min = (list, key) => Math.min(...list.map((q) => q[key])) * 1000;
  const centre = (list, key) => (max(list, key) + min(list, key)) / 2;
  const all = P(/./), rim = P(/^rim wire$/), bar = P(/^handle bar$/), floor = P(/^basket floor$/), sides = P(/^side tube/);
  const cw = P(/^corner wires$/), back = cw.filter((q) => q.z * 1000 < centre(cw, "z")), front = cw.filter((q) => q.z * 1000 > centre(cw, "z"));
  const dia = (corners, sidesN = 6) => ({ corners, flats: corners * Math.cos(Math.PI / sidesN) });
  const out = {};
  out.length = { value: span(all, "z"), part: "grip's back to the bumpers' front" };
  out.width = { value: span(sides.filter((q) => q.y * 1000 < p.runY + p.r / 2 + 0.5 && q.z * 1000 < p.zBS + 3 * p.t), "x"), part: "outside the side tubes at the back, at the runs' height" };
  out["overall width"] = { value: 0, part: `${span(all, "x").toFixed(1)} mm, the widest point` };
  const grip = P(/^handle grip$/);
  out.height = { value: max(grip.length ? grip : bar, "y"), part: "to the top of the handle grip" };
  if (max(all, "y") > out.height.value + 0.5) out["highest point"] = { value: 0, part: `${max(all, "y").toFixed(1)} mm, above the grip` };
  out["handle width"] = { value: span(bar, "x") };
  out["basket length"] = { value: span(rim, "z"), part: "outside the rim wire" };
  out["basket width"] = { value: span(back, "x"), part: "outside the back corner wires" };
  out["front width"] = { value: span(front, "x"), part: "outside the front corner wires" };
  out["rim height"] = { value: max(rim, "y") };
  const fl = floor.map((q) => ({ y: q.y * 1000, z: q.z * 1000 }));
  const floorBack = Math.min(...fl.map((q) => q.y)), floorFront = Math.max(...fl.map((q) => q.y));
  out["basket depth"] = { value: max(rim, "y") - floorBack, part: "rim top to the floor at the back" };
  out["floor rise"] = { value: floorFront - floorBack };
  const wheels = (re) => { const w = P(re); return (min(w, "z") + max(w, "z")) / 2; };
  out.wheelbase = { value: wheels(/^caster wheel front left$/) - wheels(/^caster wheel rear left$/), part: "axle to axle" };
  const endX = (re) => { const t = P(re), zMax = max(t, "z"); const e = t.filter((q) => q.z * 1000 > zMax - 6); return e.reduce((a, q) => a + q.x, 0) / e.length * 1000; };
  out["base front width"] = { value: endX(/^side tube right$/) - endX(/^side tube left$/), part: "between the side tubes' middles at the front" };
  out.tube = dia(span(bar, "y"));
  out["rim wire"] = dia(span(back, "z"));
  // the wire: the opaque run across one vertical wire in the grid, on a row between two horizontal wires
  const px = wire.k * n, y = Math.round(n - (GRID[1] * n + 0.5 * wire.pitch * px));
  const row = canvas.getContext("2d").getImageData(0, y, n, 1).data;
  let i = Math.round(GRID[0] * n + 0.5 * wire.pitch * px);
  while (i < n && row[i * 4 + 3] < 128) i++;
  let j = i; while (j < n && row[j * 4 + 3] >= 128) j++;
  // the wire's edges fall between pixels: add up the part-covered pixels on each side too
  let cover = 0;
  for (let q = i - 1; q >= 0 && row[q * 4 + 3] > 0; q--) cover += row[q * 4 + 3] / 255;
  for (let q = i; q < j; q++) cover += row[q * 4 + 3] / 255;
  for (let q = j; q < n && row[q * 4 + 3] > 0; q++) cover += row[q * 4 + 3] / 255;
  out.wire = { value: cover / px, part: "texture only, edge pixels counted by how much they cover" };
  const seat = P(/^child seat$/);
  if (seat.length) {
    const g = group.getObjectByName("child seat").geometry, pos = g.attributes.position, ix = g.index.array;
    let best = 0, normal = null;   // the flap's broad face: its normal tells how far it has swung from upright
    for (let t = 0; t < ix.length; t += 3) {
      const [a, b, c] = [0, 1, 2].map((q) => new THREE.Vector3().fromBufferAttribute(pos, ix[t + q]));
      const nrm = b.clone().sub(a).cross(c.clone().sub(a)), area = nrm.length();
      if (area > best + 1e-12) { best = area; normal = nrm.normalize(); }
    }
    const swing = THREE.MathUtils.radToDeg(Math.acos(Math.min(1, Math.abs(normal.z))));
    const open = /open/.test(state);
    if (open) out["seat swing"] = { value: swing, part: "degrees, down from folded against the gate" };
    else out["seat, folded"] = { value: 0, part: `${swing.toFixed(1)} degrees; reaches ${(max(seat, "y") - max(rim, "y")).toFixed(1)} mm above the rim` };
    out["seat hinge drop"] = { value: max(rim, "y") - min(seat, "y"), part: "rim top to the flap's hinge" };
    out["seat flap depth"] = { value: open ? span(seat, "z") : span(seat, "y") };
  }
  const lock = P(/^coin lock$/);
  if (lock.length) out["coin lock width"] = { value: span(lock, "x") };
  out["nest step, gate swing"] = { value: 0, part: "not on one model: see fits() and extra.mjs" };
  return out;
}

// ---------- Range corners and nesting ----------

// Parts that can't fit, and what clashes when the next cart nests one nest step behind (the spec's layout line "nesting", and the
// map's proposed check of each part against its twin). Worked out from the plan, not built. The bottom rack is checked as if on.
export function fits(spec, given) {
  const { sizes: s } = resolve(spec.facts, null, given);
  const p = plan(s), problems = [], ns = s["nest step"];
  // One cart
  if (p.xb + p.out > p.upAt(p.rim).x - p.r || p.xb + p.out > p.upAt(p.floorB).x - p.r) problems.push("the basket is wider than the gap between the uprights");
  if (p.handleZ + p.gripR > p.zb) problems.push("the handle isn't behind the basket's back");
  if (p.zf > p.L / 2) problems.push("the basket reaches past the cart's front");
  if (p.rackY(p.rackZf) + p.rw / 2 > p.floorY(p.rackZf)) problems.push("the bottom rack reaches the basket floor");
  // The next cart, one nest step behind: at the same place, it is its own parts one nest step further forward
  const runIn = p.runX(p.zFS - ns) - p.xF;                                   // how far inside this cart's runs the next cart's front corners are
  if (runIn < p.t) problems.push(`nesting: the next cart's front corners hit these bottom runs (${runIn.toFixed(0)} mm apart, middle to middle)`);
  if (runIn < p.r + p.plateW / 2) problems.push("nesting: the next cart's front caster plates touch these bottom runs from below (both at the casters' height)");
  const sideIn = p.sideX(p.zf1 - ns) - p.xf;                                 // how far inside this basket's sides the next basket's front corners are
  if (sideIn < p.rw) problems.push(`nesting: the next basket's rim wire hits this basket's sides (${sideIn.toFixed(0)} mm apart, middle to middle)`);
  problems.push("nesting: the next basket's rim runs into this basket's back rim wire: both rims are level at the rim height");
  // The gate turns about the rim wire's middle, so near its hinge it is below the rim's top whatever its swing
  problems.push("nesting: the swung gate starts at its hinge, below the next basket's rim, so it can't rest above it there");
  const rackUp = p.slope * ns;
  if (rackUp < p.rw) problems.push(`nesting: the next cart's rack hits this rack (it is ${rackUp.toFixed(0)} mm higher, its rim wire ${p.rw} mm)`);
  if (p.rackY(p.zFS - ns) - p.rw / 2 < p.runY + p.r) problems.push("nesting: the next cart's base front hits this cart's rack");
  if (p.rackY(p.rackZf) + rackUp + p.rw / 2 > p.floorY(p.rackZf - ns)) problems.push("nesting: the next cart's rack hits this basket's floor");
  const adLow = p.handleY - p.gripR - 2 - p.fw / 4;   // the default ad panel, hanging under the handle (guess 25a)
  // fits() gets sizes only: a coin lock's size marks the European trolley, whose ad panel goes on the basket front (spec)
  if (s["coin lock width"] == null && adLow < p.rim && p.handleZ > p.zb - ns) problems.push(`nesting: the next basket's rim hits the ad panel hanging under this handle (${(p.rim - adLow).toFixed(0)} mm)`);
  return problems;
}

// Named parts, by the layout's lines and the part phrases; repeats numbered from the front left.
const PART_OF = (name) => {
  let m;
  if ((m = /^caster (?:wheel|fork) (.+)$/.exec(name))) return ["caster", m[1]];
  if ((m = /^side tube (left|right)$/.exec(name))) return ["side tube", m[1]];
  if ((m = /^corner bumper (left|right)$/.exec(name))) return ["corner bumper", m[1]];
  if ((m = /^leg holes (left|right)$/.exec(name))) return ["leg holes", m[1]];
  return ({ "handle bar": "handle", "rim wire": "basket edges", "corner wires": "basket edges", "basket sides": "basket", "basket floor": "basket",
    "basket front": "basket", "basket brackets": "basket", "back gate panel": "back gate", "bottom rack panel": "bottom rack" })[name] ?? name;
};

export function build(spec, opts) {
  const model = buildModel(spec, opts);
  nameParts(model.group, PART_OF);
  // A marker prints over a part: it was given a mesh's name, and takes that mesh's spec name now (like "handle")
  model.group.traverse((o) => { if (o.userData.marker) o.userData.on = model.group.getObjectByName(o.userData.on)?.userData.part ?? o.userData.on; });
  return model;
}
