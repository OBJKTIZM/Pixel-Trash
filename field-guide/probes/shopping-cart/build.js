// Probe: shopping cart, third round and a quick check on draft 0.6. Builds every variant, state and two damages from spec.json (format 7), and
// measures them back. Built only from the spec, the shared lists, the map (parts 3 and 6), the template and the tube frame recipe.
// Each "guess N" is explained in report.md; step guesses are marked "step guess:".
// Axes: +Z is the direction of travel, +Y up. All numbers in this file are mm until a geometry is made.
import { THREE, mm, resolve, spin, finish, points, box, canvasTexture, upright, nameParts, pathPoints, detailAt, marker } from "../tools/probe.js";

export const damages = ["bent", "snapped"];
export const showcase = ["standard cart", "compact cart", "large cart", "european trolley"];

// Picks and switches when the browser sends none. The template: a pick's default is its first option, and a switch starts off.
export const options = { "caster wheel": "gray rubber tire", finish: "plated", "ad panel": "on the handle", "bottom rack": false };

// Triangle steps, in the shared lists' order. The casters are the cart's main round parts and a must-have (rule 6, agreed), built
// on the class's lowest count, so they only go up. Tubes and wires are on 6 sides already (rule 3) and stay there going up (shared
// lists: a tube frame gains bend pieces, not sides); the panels are single faces (rule 4).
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

// The tints (format 7, and a variant's own since 2026-12-06): the object's zones, a variant's own colors over them, and any color
// the browser sends as a pick by zone name. The default is each list's first. guess 30: the shades are placeholders.
const TINT = { silver: "#c3c7cc", red: "#a8332a", gray: "#55575c", grey: "#55575c", blue: "#2f5a8f", green: "#2f6b34", yellow: "#d8b23a", black: "#2a2b2e", white: "#e8e8e4" };
const firstWord = (list) => String(list ?? "").split(/,\s*(?:or\s+)?|\s+or\s+/)[0].trim();
function tintsOf(facts, variant, picks) {
  const own = facts.variants?.[variant]?.tints || {}, out = {};
  for (const zone of new Set([...Object.keys(facts.tints || {}), ...Object.keys(own)])) {
    const word = picks[zone] ?? firstWord(own[zone] ?? facts.tints[zone]);
    out[zone] = TINT[word] ?? (/^#[0-9a-f]{6}$/i.test(word) ? word : "#888888");
  }
  return out;
}

// ---------- Layout: every position, from the sizes ----------

const CASTER = 127;   // the shared caster's default (shared lists); the spec: "the casters are the shared caster at its default size"
const GAP = 5;        // guess 7: "just" in front of, behind or clear of: the tube frame recipe's 5 mm, edge to edge (was 10)
// guess 34: a gate resting on something sits 0.5 mm off it, so the triangle test can tell resting from crossing
const REST_AIR = 0.5;

function plan(s, bendsMode) {
  const t = s.tube, rw = s["rim wire"], L = s.length, W = s.width, H = s.height, r = t / 2;
  const Dc = CASTER, cTall = 1.3 * Dc, wheelW = Dc / 4, trail = Dc / 4;   // the recipe's caster
  // The spec (0.6): the shared caster "with its top plate as wide as its fork", which straddles the wheel; the prose: "the plate's
  // length along the run stays the shared one", the recipe's 0.7 of the diameter. The fork: two flat bars t/5 thick, 1 mm off the
  // wheel (guess 13), so across its outsides it is the wheel's width plus 2 mm plus two bars.
  const forkW = wheelW + 2 + 2 * (t / 5), plateW = forkW, plateL = 0.7 * Dc;
  const gripR = 1.2 * r;                                   // the recipe: a grip is a fifth thicker than its tube
  const handleY = H - gripR, handleZ = -L / 2 + gripR * HEX;   // the spec: height to the grip's top, length from the grip's back
  // The spec: the bumpers reach "just past the front caster plates" (guess 7: 10 mm). A swiveling wheel trails behind its stem
  // (recipe), so the plate, centred on the stem, reaches further forward than the wheel.
  const zFS = L / 2 - GAP - Math.max(plateL / 2, Dc / 2 - trail);
  const zFW = zFS - trail, zBW = zFW - s.wheelbase, zBS = zBW;   // guess 11: the wheelbase is axle to axle; the back pair is fixed
  const runY = cTall + r;                                  // the bottom runs sit on the casters' top plates
  const hw = s["handle width"], xH = hw / 2 - r;            // the spec: handle width across its ends' outsides. guess 9: flush with the uprights' outsides
  // The spec: width across the outside of the bottom runs where they end at the bends. The bend's curve (recipe) starts a little
  // before the corner point, so the corner point moves out until the run's end has its outside at the width.
  const xF = s["base front width"] / 2;
  let xB = W / 2 - r * HEX, runEnd = null;
  for (let i = 0; i < 6; i++) {
    runEnd = rounded([V(xF, runY, zFS), V(xB, runY, zBS), V(xH, handleY, handleZ)], 2 * t, bendsMode)[1];   // the first point of the bend
    const cosA = Math.cos(Math.atan2(xB - xF, zFS - zBS));   // the run's slant: its outside is across the flats, square to the run
    xB += W / 2 - (runEnd.x + r * HEX * cosA);
  }
  const runX = (z) => xB + ((xF - xB) * (z - zBS)) / (zFS - zBS);
  const upAt = (y) => { const f = (y - runY) / (handleY - runY); return { x: xB + (xH - xB) * f, z: zBS + (handleZ - zBS) * f }; };
  // The hinge rod: a rim wire across between the uprights, the gate hinge rise above the rim. guess 32: the rise is to the rod's
  // middle, and the rod meets the uprights' middles (recipe: a tube meeting another's side stops at its middle).
  const rim = s["rim height"], rodY = rim + s["gate hinge rise"], rod = upAt(rodY), rodZ = rod.z, rodX = rod.x;
  // The basket: sizes outside the rim wire. guess 4: the back gate hangs straight down from the rod, so the basket's back (the gate)
  // lies in the rod's plane; the uprights pass beside the basket, since it is narrower than the width.
  const depth = s["basket depth"], bl = s["basket length"], bw = s["basket width"], fw = s["front width"];
  const floorB = rim - depth, floorF = floorB + s["floor rise"];
  const out = rw / 2 * HEX;                                // a wire's outside, past its middle line (flats outward)
  const zb1 = rodZ, zb = zb1 - out, zf = zb + bl, zf1 = zf - out;
  const yR = rim - rw / 2;                                 // the rim wire's middle line (a corner on top)
  const xb = bw / 2 - out, xf = fw / 2 - out;
  const sideX = (z) => xb + ((xf - xb) * (z - zb1)) / (zf1 - zb1);
  const floorY = (z) => floorB + ((floorF - floorB) * (z - zb1)) / (zf1 - zb1);
  // The back gate: its own rim wire frame just inside the basket's back corners; its top wire is the back of the rim, and its
  // sides reach on up to the hinge rod
  const xg = xb - rw, yGt = yR, yGb = floorB + rw / 2;
  const hingeY = rim - s["seat hinge drop"], flapD = s["seat flap depth"], flapT = 12;   // guess 23: the flap is 12 mm thick
  // The bottom rack: held at its back near the bends, to just behind the front casters, a tube's thickness over the runs at its back
  const slope = s["floor rise"] / bl;
  const rackZb = zBS + 2 * t + GAP, rackZf = zFW - Dc / 2 - GAP;   // guess 22: clear of the back bend's curve, and of the front wheels
  const rackY = (z) => runY + r + t + rw / 2 + slope * (z - rackZb);
  // The ad panel: half the front width across, as tall as from the handle bar's top down to a tube's thickness above the rim
  const adW = fw / 2, adH = handleY + r - (rim + t), adT = 8;   // guess 25: 8 mm thick
  return { t, r, rw, L, W, H, Dc, cTall, wheelW, trail, forkW, plateW, plateL, gripR, handleY, handleZ, zFS, zFW, zBW, zBS, runY, xF, xB, runEnd, hw, xH, runX, upAt,
    rodY, rodZ, rodX, rim, depth, bl, bw, fw, floorB, floorF, zb, zf, out, yR, xb, xf, zb1, zf1, sideX, floorY, xg, yGt, yGb, hingeY, flapD, flapT, slope,
    rackZb, rackZf, rackY, adW, adH, adT };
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

  // --- The basket: rim wire round the top of the sides and front and down each corner, panels in the wires' middle plane (recipe).
  // The back's top wire is the gate's. ---
  const rimPath = [V(p.xb, p.yR, p.zb1), V(p.xf, p.yR, p.zf1), V(-p.xf, p.yR, p.zf1), V(-p.xb, p.yR, p.zb1)];
  paths.push(["rim wire", "rim wire", rimPath]);
  add("rim wire", sweep(bends(rimPath, 2 * p.rw), hex(p.rw / 2), Y, UV.frame));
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

  // --- The hinge rod: a rim wire across between the uprights, the gate hinge rise above the rim ---
  const rodPath = [V(-p.rodX, p.rodY, p.rodZ), V(p.rodX, p.rodY, p.rodZ)];
  paths.push(["hinge rod", "hinge rod", rodPath]);
  add("hinge rod", sweep(rodPath, hex(p.rw / 2), Y, UV.frame));
  // --- The back gate: a wire panel in its own rim wire frame, hanging shut from the hinge rod. Its sides run from the bottom up to
  // the rod; its top wire is the back of the rim, joining the sides at their middles (recipe: joins overlap) ---
  const gatePath = [V(-p.xg, p.rodY, p.zb1), V(-p.xg, p.yGb, p.zb1), V(p.xg, p.yGb, p.zb1), V(p.xg, p.rodY, p.zb1)];
  paths.push(["back gate", "back gate", gatePath]);
  add("back gate", sweep(bends(gatePath, 2 * p.rw), hex(p.rw / 2), Z, UV.frame));
  const gateTop = [V(-p.xg, p.yGt, p.zb1), V(p.xg, p.yGt, p.zb1)];
  paths.push(["gate top wire", "gate top wire", gateTop]);
  add("gate top wire", sweep(gateTop, hex(p.rw / 2), Y, UV.frame));
  add("back gate panel", [quad([0, 1], [0, 1], (a, b) => V((2 * a - 1) * (p.xg - 0.5), p.yGb + (p.yGt - p.yGb) * b, p.zb1), (q) => gateUV(q.x + p.xg, q.y - p.yGb))], "wire");
  // The leg holes: openings in the gate's wire, printed (map part 3), so each leaves a marker. guess 23a: each a quarter of the gate
  // wide and 100 mm tall, from "just" (GAP) over the seat's hinge, either side of the middle.
  const holes = [-1, 1].map((sx) => ({ x: sx * 0.22 * 2 * p.xg, w: 0.25 * 2 * p.xg, y0: p.hingeY + GAP, h: 100 }));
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

  // --- The ad panel: half the front width across, from the handle bar's top down to a tube above the rim, where the pick puts it.
  // On the handle it hangs from the back of the bar's middle, facing the person pushing; on the front it hangs from the rim wire,
  // facing forward, the same size. 8 mm thick (spec 0.6). guess 25a: on the handle its top is level with the bar's and its front against the grip's back (the grip covers
  // the bar's middle); on the front its top is level with the rim's and its back against the rim wire's front. ---
  if (has("ad panel") && p.adH > 0) {
    const onHandle = /handle/.test(o["ad panel"]);
    const at = onHandle ? [0, p.handleY + p.r - p.adH / 2, p.handleZ - p.gripR * HEX - p.adT / 2] : [0, p.rim - p.adH / 2, p.zf1 + p.out + p.adT / 2];
    add("ad panel", [cuboid(p.adW, p.adH, p.adT, at, UV.ad)]);
  }
  // The coin lock (the European's own loose part): a box on the front of the handle's middle, half as deep as it is wide, its top
  // level with the grip's and its bottom 25 mm above the hinge rod's middle (spec 0.6). The grip covers the bar's middle (guess 9),
  // so it sits against the grip's front.
  const lock = lockOf(s, p), lockAt = V(0, (lock.y0 + lock.y1) / 2, (lock.z0 + lock.z1) / 2);
  if (has("coin lock") && lock.h > 0) {
    if (detail.coinLock === false) markers.push(["coin lock", lockAt, "handle bar"]);
    else add("coin lock", [cuboid(lock.w, lock.h, lock.z1 - lock.z0, lockAt.toArray(), UV.lock)]);
  }

  // --- Corner bumpers: a plastic cap on the front of each front corner, no wider than the tube, just past the front caster plates ---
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
  // guess 13: plate and fork plates 5 mm (the recipe's flat bar), a round bearing under a swiveling caster's plate, no wider than the
  // plate, a 4 mm bevel. guess 13a: the fork still straddles the wheel (a quarter of its diameter), so it is wider than the plate.
  if (has("caster")) for (const [end, stem, axle] of [["front", p.zFS, p.zFW], ["rear", p.zBS, p.zBW]]) for (const [hand, sx] of [["left", -1], ["right", 1]]) {
    if (damage === "snapped" && end === "rear" && hand === "right") continue;   // the spec: snapped breaks off the back caster on the hero side (guess 27: +X)
    const x = sx * (end === "front" ? p.xF : p.xB), R = p.Dc / 2, h = p.wheelW / 2;
    add(`caster wheel ${end} ${hand}`, wheel(R, h, wheelSides, V(x, R, axle), face, detail.hard ? 0 : 4));
    const forkTop = p.cTall - 5 - (end === "front" ? 8 : 0), forkLen = forkTop - (R - 15), zMid = (stem + axle) / 2, zLen = Math.abs(stem - axle) + p.t;
    const fork = [cuboid(p.plateW, 5, p.plateL, [x, p.cTall - 2.5, stem], UV.frame), ...[-1, 1].map((q) => cuboid(p.t / 5, forkLen, zLen, [x + q * (h + 1 + p.t / 10), forkTop - forkLen / 2, zMid], UV.frame))];
    if (end === "front") fork.push(...drum(p.plateW / 2, 8, V(x, p.cTall - 9, stem), UV.frame));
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
  // A probe extra, not a spec state: the gate swung up and in on its hinge rod, as when the next cart nests (with the seat folded on
  // it). Spec 0.6: it swings until it rests on the cart ahead ("middle"), or at the front of a row back down on the next basket's
  // side rims ("front").
  const rest = nested ? gateRest(p, s["nest step"], { ahead: nested === "middle", adOnHandle: has("ad panel") && /handle/.test(o["ad panel"]) }) : null;
  if (rest) for (const [name, geos] of meshes) if (/^(back gate|gate top wire|child seat)/.test(name)) for (const g of geos) turnAbout(g, p.rodY, p.rodZ, -rest.swing);

  // --- Texture and materials ---
  const texSize = spec.shared.classTable[cls].texture;
  const pitch = 8 * s.wire;   // the recipe: a wire grid's openings about eight wires across
  const tint = tintsOf(facts, variant, v.picks);
  const look = { frame: tint["frame and basket"], grip: tint["handle grip"], seat: tint["child seat"], bumpers: tint.bumpers, wheel: o["caster wheel"] };
  const { texture, canvas } = canvasTexture(texSize, (ctx, n) => paint(ctx, n, { s, p, k, pitch, holes, look, maxMM }));
  const plated = /plated/.test(o.finish);   // guess 29: one material; the finish changes only its shine
  const solid = new THREE.MeshStandardMaterial({ map: texture, metalness: plated ? 0.55 : 0.2, roughness: 0.4, name: [].concat(v.material).join(", ") });
  const wire = new THREE.MeshStandardMaterial({ map: texture, metalness: plated ? 0.45 : 0.2, roughness: 0.4, alphaTest: 0.3, alphaToCoverage: true, side: THREE.DoubleSide, name: "wire panels" });
  const group = new THREE.Group();
  group.name = "shopping cart";
  for (const [name, geos, kind] of meshes) group.add(Object.assign(new THREE.Mesh(mergeAll(geos), kind === "wire" ? wire : solid), { name }));
  for (const [name, at, on] of markers) group.add(marker(name, at.toArray().map(mm), on));   // `on` is a mesh name until nameParts
  // guess 33: the pivot is the base's middle (map part 3) of the whole footprint. The ad panel on the handle hangs behind the grip, past the length's end, so the
  // model is centred on its whole footprint, not on the length.
  const b0 = box(group), shift = V(-(b0.min.x + b0.max.x) / 2, 0, -(b0.min.z + b0.max.z) / 2);
  for (const o of group.children) o.isMesh ? o.geometry.translate(shift.x, 0, shift.z) : o.position.add(shift);
  p.shift = shift.clone().multiplyScalar(1000);
  if (damage === "snapped") tip(group, p);
  if (!damage && !nested) group.userData.points = paths.flatMap(([id, mesh, path, closed]) => pathPoints(id, mesh, path.map((q) => q.clone().multiplyScalar(0.001).add(shift)), { closed }));
  return { group, canvas, texSize, named, material: [].concat(v.material).join(", "), sizes: s, state, frontUV, frontMesh: "basket front", plan: p, wire: { pitch, k }, wheelSides, rackOn, tints: tint, rest };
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
  const frame = look.frame ?? "#c3c7cc";
  const fill = (rect, color) => { ctx.fillStyle = color; ctx.fillRect((rect[0] - 0.006) * n, (rect[1] - 0.012) * n, (rect[2] - rect[0] + 0.012) * n, (rect[3] - rect[1] + 0.024) * n); };
  fill(UV.frame, frame); fill(UV.grip, look.grip ?? "#a8332a"); fill(UV.seat, look.seat ?? "#a8332a"); fill(UV.bumper, look.bumpers ?? "#55575c");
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
  const all = P(/./), rim = P(/^rim wire$/), bar = P(/^handle bar$/), floor = P(/^basket floor$/), gateTop = P(/^gate top wire$/), rod = P(/^hinge rod$/);
  const cw = P(/^corner wires$/), backCw = cw.filter((q) => q.z * 1000 < centre(cw, "z")), front = cw.filter((q) => q.z * 1000 > centre(cw, "z"));
  const dia = (corners, sidesN = 6) => ({ corners, flats: corners * Math.cos(Math.PI / sidesN) });
  const out = {};
  const grip = P(/^handle grip$/), back = (grip.length ? grip : bar);
  out.length = { value: max(all, "z") - min(back, "z"), part: "grip's back to the bumpers' front" };
  if (min(all, "z") < min(back, "z") - 0.5) out["longest reach"] = { value: 0, part: `${span(all, "z").toFixed(1)} mm overall: something reaches past the grip's back` };
  // Width: the outside of the bottom runs where they end at the bends. The run's outside face is read from the mesh: the middle of
  // its side flat at the run's front end and at its end (a mitred ring), and followed to the square cut through the run's end.
  const runOut = (hand, k) => {
    const sh = p.shift ?? V(0, 0, 0), front = V(k * p.xF, p.runY, p.zFS).add(sh), end = V(k * p.runEnd.x, p.runEnd.y, p.runEnd.z).add(sh);
    const flat = (c) => {   // the two outermost corners of the ring round c, averaged
      const ring = P(new RegExp(`^side tube ${hand}$`)).map((q) => V(q.x * 1000, q.y * 1000, q.z * 1000)).filter((q) => q.distanceTo(c) < 1.1 * p.r);
      const seen = new Map(); for (const q of ring) seen.set(q.toArray().map((v) => v.toFixed(2)).join(), q);
      const two = [...seen.values()].sort((a, b) => k * (b.x - a.x)).slice(0, 2);
      return two[0].clone().add(two[1]).multiplyScalar(0.5);
    };
    const A = flat(front), B = flat(end), dir = B.clone().sub(A).normalize(), run = end.clone().sub(front).normalize();
    return A.x + dir.x * (end.clone().sub(A).dot(run) / dir.dot(run));
  };
  out.width = { value: runOut("right", 1) - runOut("left", -1), part: "outside the bottom runs where they end at the bends" };
  out["overall width"] = { value: 0, part: `${span(all, "x").toFixed(1)} mm, the widest point` };
  out.height = { value: max(grip.length ? grip : bar, "y"), part: "to the top of the handle grip" };
  if (max(all, "y") > out.height.value + 0.5) out["highest point"] = { value: 0, part: `${max(all, "y").toFixed(1)} mm, above the grip` };
  out["handle width"] = { value: span(bar, "x") };
  out["basket length"] = { value: max(rim, "z") - min(gateTop, "z"), part: "outside the rim wire: the gate's top wire to the front" };
  out["basket width"] = { value: span(backCw, "x"), part: "outside the back corner wires" };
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
  out["rim wire"] = dia(span(backCw, "z"));
  out["gate hinge rise"] = { value: centre(rod, "y") - max(rim, "y"), part: "rim top to the hinge rod's middle" };
  // The grip over the hinge rod, edge to edge (spec 0.6: at least 5 mm): both run across, so it is their middles' distance in the
  // side view less each one's half thickness (to the hex corners, so a little short of the true gap)
  const gripOrBar = grip.length ? grip : bar;
  const gapRod = Math.hypot(centre(gripOrBar, "z") - centre(rod, "z"), centre(gripOrBar, "y") - centre(rod, "y")) - span(gripOrBar, "y") / 2 - span(rod, "y") / 2;
  out["grip over the hinge rod"] = { value: 0, part: `${gapRod.toFixed(1)} mm edge to edge; the grip ${(centre(rod, "z") - centre(gripOrBar, "z")).toFixed(1)} mm behind the rod, middle to middle` };
  // The caster's top plate against its fork (spec 0.6: as wide as its fork), on a back caster
  const fk = P(/^caster fork rear left$/);
  if (fk.length && !group.userData.tipped) {
    const plate = fk.filter((q) => q.y * 1000 > p.cTall - 2.5), bars = fk.filter((q) => q.y * 1000 < p.cTall - 6);
    out["caster plate"] = { value: 0, part: `${span(plate, "x").toFixed(1)} mm across; the fork ${span(bars, "x").toFixed(1)} mm across its outsides` };
  }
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
    else out["seat, folded"] = { value: 0, part: `${swing.toFixed(1)} degrees; its top ${(max(rim, "y") - max(seat, "y")).toFixed(1)} mm below the rim` };
    out["seat hinge drop"] = { value: max(rim, "y") - min(seat, "y"), part: "rim top to the flap's hinge" };
    out["seat flap depth"] = { value: open ? span(seat, "z") : span(seat, "y") };
  }
  const lock = P(/^coin lock$/);
  if (lock.length) out["coin lock width"] = { value: span(lock, "x") };
  if (lock.length) out["coin lock top"] = { value: 0, part: `${(max(lock, "y") - out.height.value).toFixed(1)} mm from the grip's top; ${span(lock, "z").toFixed(1)} deep, ${span(lock, "y").toFixed(1)} tall` };
  if (lock.length && rod.length) out["coin lock bottom"] = { value: 0, part: `${(min(lock, "y") - centre(rod, "y")).toFixed(1)} mm above the hinge rod's middle` };
  const ad = P(/^ad panel$/);
  if (ad.length) out["ad panel"] = { value: 0, part: `${span(ad, "x").toFixed(1)} by ${span(ad, "y").toFixed(1)} mm, ${span(ad, "z").toFixed(1)} thick; ${(min(ad, "y") - max(rim, "y")).toFixed(1)} mm over the rim` };
  out["nest step, gate rest"] = { value: 0, part: "not on one model: see fits() and extra.mjs" };
  return out;
}

// ---------- Range corners and nesting ----------

// How the next cart, one nest step behind, sits against this one: at the same place it is its own parts one nest step further
// forward. Each number is middle to middle, as the spec's nesting line measures. Used by fits() and extra.mjs.
export function nestRoom(p, ns) {
  return {
    runsCloseIn: p.runX(p.zFS - ns) - p.xF,              // the next cart's front corners (and front caster plates) inside these runs
    sidesCloseIn: p.sideX(p.zf1 - ns) - p.xf,            // the next basket's front corners inside these sides
    floorRises: p.slope * ns,                            // the next floor over this floor, and the next rack over this rack
    rackOverBase: p.rackY(p.zFS - ns) - p.rw / 2 - (p.runY + p.r),          // this rack's underside over the next base front's top
    rackUnderFloor: p.floorY(p.rackZf - ns) - (p.rackY(p.rackZf) + p.rw / 2), // this floor over the next rack's front
    rodOverRim: p.rodY - p.rw / 2 - p.rim,               // this hinge rod's underside over the next rim's top
    handleOverRim: p.handleY - p.gripR - p.rim,          // this handle grip's underside over the next rim's top
    adOverRim: p.adH > 0 ? p.handleY + p.r - p.adH - p.rim : null,   // this ad panel's bottom over the next rim (on the handle)
    gripOverRod: Math.hypot(p.handleZ - p.rodZ, p.handleY - p.rodY) - p.gripR - p.rw / 2,   // spec 0.6: at least 5 mm, edge to edge
  };
}

// The coin lock against its own cart's swung gate: the gate's top wire under the lock's box, edge to edge (spec 0.6: "so the cart's
// own swung gate passes under it")
function lockClear(s, p, swing) {
  const L = lockOf(s, p), [dz, dy] = swungTop(p, swing), z = p.rodZ + dz, y = p.rodY + dy;
  return Math.hypot(Math.max(L.z0 - z, 0, z - L.z1), Math.max(L.y0 - y, 0, y - L.y1)) - p.rw / 2;
}

// The nesting room for some sizes, without building: for extra.mjs's tables and corners
export function nestFor(spec, given, variant = null) {
  const v = resolve(spec.facts, variant, given), s = v.sizes, p = plan(s), ns = s["nest step"];
  const adOnHandle = /handle/.test({ ...options, ...v.picks }["ad panel"]);
  const front = gateRest(p, ns, { ahead: false }), middle = gateRest(p, ns, { ahead: true, adOnHandle });
  const out = { tube: p.t, nestStep: ns, ...nestRoom(p, ns), frontSwing: front.swing, frontOn: front.on, frontPastNextFront: front.past,
    // the front gate's frame against its own basket's sides where its end lies: how far each side wire's outside is past the rim's
    frontPastOwnSides: p.xg + p.rw / 2 - (p.sideX(front.zEnd) + p.out), middleSwing: middle.swing, middleOn: middle.on, reaches: front.reaches && middle.reaches };
  if (s["coin lock width"] != null) Object.assign(out, { lockOverFrontGate: lockClear(s, p, front.swing), lockOverMiddleGate: lockClear(s, p, middle.swing) });
  return out;
}

// Where the swung gate's top wire lies, about the rod: [z, y] of its middle from the rod's middle
const swungTop = (p, swing) => { const h = p.rodY - p.yGt, a = THREE.MathUtils.degToRad(swing); return [h * Math.sin(a), -h * Math.cos(a)]; };

// The coin lock's box: as wide as its size, half as deep, from the grip's top down to 25 mm above the hinge rod's middle (spec 0.6)
function lockOf(s, p) {
  const w = s["coin lock width"] ?? 80, z0 = p.handleZ + p.gripR * HEX, y1 = p.H, y0 = p.rodY + 25;
  return { w, h: y1 - y0, z0, z1: z0 + w / 2, y0, y1 };
}

// How far a gate swings in a nest (spec 0.6): "until it rests on the cart ahead, on the top of its handle grip or the ad panel hung
// behind it, or, at the front of a row, back down on the next basket's side rims". Worked in the side view about this gate's own
// rod; the cart ahead stands one nest step forward, the next cart one nest step back. Each thing it may rest on is a point the
// gate's underside must stay `k` above; the gate rests at the steepest such angle. `ahead`: a cart ahead (the gate rises onto it);
// otherwise the gate is at the front of a row and lies back down. Gives the swing (degrees from hanging shut), what it rests on,
// and whether the gate is long enough to reach it.
export function gateRest(p, ns, { ahead, adOnHandle }) {
  const len = p.rodY - p.yGb, deg = THREE.MathUtils.radToDeg, found = [];
  const onPoint = (on, dz, dy, k) => {   // the gate's line through the rod, its underside k from the point
    const R = Math.hypot(dz, dy), along = Math.sqrt(Math.max(0, R * R - k * k));
    found.push({ on, theta: Math.atan2(dy, dz) + Math.asin(k / R), reaches: along <= len });
  };
  if (ahead) {
    // The grip's top corner (a 6-sided sleeve, corner up), under the gate's side wires (their corner points down: rw/2)
    onPoint("the handle grip ahead", p.handleZ + ns - p.rodZ, p.H - p.rodY, p.rw / 2 + REST_AIR);
    // The ad panel behind the grip: its back top edge, under the gate's wire panel (the side wires pass outside it)
    if (adOnHandle && p.adH > 0) onPoint("the ad panel ahead", p.handleZ - p.gripR * HEX - p.adT + ns - p.rodZ, p.handleY + p.r - p.rodY, REST_AIR);
  } else {
    // The gate's bottom wire, at its far end, across two side rim wires: middles a rim wire apart. The rims are level, so its own
    // basket's side rims are as high as the next basket's; past the next basket's front only its own are under the gate's end.
    // The gate falls until its far end, its lowest point, meets them (a rim nearer the rod is met later).
    const sin = (p.yR + p.rw + REST_AIR - p.rodY) / len, theta = Math.asin(sin), zEnd = p.rodZ + len * Math.cos(theta);
    found.push({ on: zEnd <= p.zf1 - ns ? "the next basket's side rims" : "its own basket's side rims, past the next basket's front", theta, reaches: true, past: zEnd - (p.zf1 - ns), zEnd });
  }
  const use = found.filter((f) => f.reaches), best = (use.length ? use : found).reduce((a, b) => (b.theta > a.theta ? b : a));
  return { swing: 90 + deg(best.theta), on: best.on, reaches: use.length > 0, past: best.past, zEnd: best.zEnd };
}

// Parts that can't fit, and what clashes when the next cart nests one nest step behind (the spec's nesting line). Worked out
// from the plan, not built; extra.mjs builds the row and tests real triangles. The bottom rack is checked as if on.
export function fits(spec, given) {
  const { sizes: s } = resolve(spec.facts, null, given);
  const p = plan(s), problems = [], ns = s["nest step"], t = p.t, n = nestRoom(p, ns), mm1 = (x) => x.toFixed(1);
  // One cart
  if (p.xb + p.out > p.upAt(p.rim).x - p.r || p.xb + p.out > p.upAt(p.floorB).x - p.r) problems.push("the basket is wider than the gap between the uprights");
  if (p.handleZ > p.zb1) problems.push("the handle isn't behind the basket's back");
  if (p.zf > p.L / 2) problems.push("the basket reaches past the cart's front");
  if (p.rackY(p.rackZf) + p.rw / 2 > p.floorY(p.rackZf)) problems.push("the bottom rack reaches the basket floor");
  if (p.hingeY + p.flapD > p.rim) problems.push("the folded seat flap stands above the rim");
  if (p.adH <= 0) problems.push("no room for the ad panel between the handle bar's top and a tube above the rim");
  if (n.gripOverRod < 5) problems.push(`the handle grip is ${mm1(n.gripOverRod)} mm from the hinge rod, edge to edge, under 5`);
  // Nesting: each part moves in or up from its twin by at least a tube's thickness; the bottom runs and caster plates by two
  if (n.runsCloseIn < 2 * t) problems.push(`nesting: the bottom runs and caster plates close in ${mm1(n.runsCloseIn)} mm a nest step, under two tubes (${mm1(2 * t)})`);
  if (n.sidesCloseIn < t) problems.push(`nesting: the basket's sides close in ${mm1(n.sidesCloseIn)} mm a nest step, under a tube (${mm1(t)})`);
  if (n.floorRises < t) problems.push(`nesting: the floor and rack rise ${mm1(n.floorRises)} mm a nest step, under a tube (${mm1(t)})`);
  if (n.rackOverBase < 0) problems.push("nesting: the next cart's base front hits this cart's rack");
  if (n.rackUnderFloor < 0) problems.push("nesting: the next cart's rack hits this basket's floor");
  if (n.rodOverRim <= 0) problems.push("nesting: the next basket's rim meets this hinge rod");
  if (n.handleOverRim <= 0) problems.push("nesting: the next basket's rim meets this handle");
  // fits() gets sizes only: a coin lock's size marks the European trolley, whose ad panel goes on the basket front (spec)
  if (s["coin lock width"] == null && n.adOverRim != null && n.adOverRim <= 0) problems.push("nesting: the next basket's rim meets the ad panel under this handle");
  // The gates (spec 0.6): each rests on the cart ahead, or at the front of a row on the next basket's side rims. fits() gets sizes
  // only: a coin lock's size marks the European, whose ad panel is on the basket front.
  const onHandle = s["coin lock width"] == null;
  const front = gateRest(p, ns, { ahead: false }), middle = gateRest(p, ns, { ahead: true, adOnHandle: onHandle });
  if (!front.reaches) problems.push(`nesting: the front cart's gate doesn't reach the next basket's rims`);
  if (!middle.reaches) problems.push(`nesting: a gate doesn't reach the cart ahead to rest on it`);
  if (front.swing < 0 || middle.swing > 180) problems.push("nesting: a gate's rest is past where it can swing");
  // The coin lock clears its own cart's swung gate, at both rests
  if (s["coin lock width"] != null) for (const [where, r] of [["at the front of a row", front], ["resting on the cart ahead", middle]]) {
    const gap = lockClear(s, p, r.swing);
    if (gap <= 0) problems.push(`the swung gate's top wire hits the coin lock ${where} (${mm1(-gap)} mm)`);
  }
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
    "basket front": "basket", "basket brackets": "basket", "back gate panel": "back gate", "gate top wire": "back gate", "bottom rack panel": "bottom rack" })[name] ?? name;
};

export function build(spec, opts) {
  const model = buildModel(spec, opts);
  nameParts(model.group, PART_OF);
  // A marker prints over a part: it was given a mesh's name, and takes that mesh's spec name now (like "handle")
  model.group.traverse((o) => { if (o.userData.marker) o.userData.on = model.group.getObjectByName(o.userData.on)?.userData.part ?? o.userData.on; });
  return model;
}
