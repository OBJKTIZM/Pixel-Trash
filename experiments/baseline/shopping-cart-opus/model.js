// Shopping cart, seat folded: the baseline of field-guide/probes/shopping-cart (standard cart).
// All numbers are millimetres until a geometry is made. +Z is the front, Y is up.
import * as THREE from "three";

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const SHIFT = 4;                       // the detailed model is centred on its whole footprint, 4 mm forward

// ---------- Sizes, from the detailed model ----------
const TUBE = 24.9, GRIP = 26.5;        // across a 3-sided tube's flat: as far round as the 6-sided one
const RUN_Y = 177.55, FRONT_X = 115.8, FRONT_Z = 454.55, BACK_X = 287.76, BACK_Z = -383.6;   // the bottom runs, and where they turn up
const TOP_X = 282.84, TOP_Y = 1001.06, TOP_Z = -491.06, NOSE_Z = 508, NOSE_X = 109;                         // the handle, and the bumpers' fronts
const RIM = 914.4, FLOOR_B = 347.47, FLOOR_F = 438.18, GATE_Z = -486.38, NOSE = 306.47;       // the basket, outside its wires
const BACK_W = 211.34, FRONT_W = 135.25, ROD_Y = 965.2, ROD_X = 283, GATE_X = 199.87, GATE_LOW = 351.47;
const LEAN = 0.25;                     // how far a 3-sided tube's shading leans from round to flat
const LIFT = 1.5;                      // the corner looks smaller than the flat, so the tube sits this far toward it
const RIM_WIRE = 8, WIRE = 5, PITCH = 40;
const WHEEL_R = 63.5, WHEEL_H = 15.875, PLATE_Y = 166.5;

// ---------- The texture layout, in pixels from the bottom left ----------
const SIZE = 1024, K = 0.72;           // K: pixels to a millimetre on the wire panels
const AT = {
  side: [6, 600], gate: [590, 560], floor: [6, 207], nosePanel: [590, 207],        // each panel's own piece, its lower left corner
  tube: [6, 8, 1012, 24], handle: [6, 42, 1012, 24], ad: [8, 76, 226, 124],         // x, y, width, height
  frame: [250, 80, 50, 50], seat: [320, 80, 110, 66], tread: [450, 80, 40, 40],
  plate: [510, 80, 32, 64], front: [560, 80, 41, 85], rear: [620, 80, 18, 85],
  wheel: [905, 300, 78],                                                          // the middle and radius
};
const uvPx = (x, y) => [x / SIZE, y / SIZE];
const mid = ([x, y, w, h]) => (a, b) => uvPx(x + 4 + (w - 8) * a, y + 4 + (h - 8) * b);

const whole = ([x, y, w, h]) => (a, b) => uvPx(x + w * a, y + h * b);

// ---------- Geometry ----------
class Mesh {
  constructor() { this.p = []; this.n = []; this.t = []; }
  tri(points, normals, uvs) {          // wound to face along the normals it is given
    const [a, b, c] = points, face = b.clone().sub(a).cross(c.clone().sub(a)), sum = normals[0].clone().add(normals[1]).add(normals[2]);
    for (const i of face.dot(sum) >= 0 ? [0, 1, 2] : [0, 2, 1]) {
      this.p.push(points[i].x / 1000, points[i].y / 1000, (points[i].z + SHIFT) / 1000); this.n.push(...normals[i].toArray()); this.t.push(...uvs[i]);
    }
  }
  quad(q, n, uv) {                     // four corners in order round
    const N = Array.isArray(n) ? n : [n, n, n, n];
    for (const [a, b, c] of [[0, 1, 2], [0, 2, 3]]) this.tri([q[a], q[b], q[c]], [N[a], N[b], N[c]], [uv[a], uv[b], uv[c]]);
    return this;
  }
  done() {
    const g = new THREE.BufferGeometry(), seen = new Map(), P = [], N = [], T = [], I = [];
    for (let i = 0; i < this.p.length / 3; i++) {
      const p = this.p.slice(i * 3, i * 3 + 3), n = this.n.slice(i * 3, i * 3 + 3), t = this.t.slice(i * 2, i * 2 + 2), key = [...p, ...n, ...t].map((v) => v.toFixed(5)).join();
      if (!seen.has(key)) { seen.set(key, P.length / 3); P.push(...p); N.push(...n); T.push(...t); }
      I.push(seen.get(key));
    }
    g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(N, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(T, 2)); g.setIndex(I);
    return g;
  }
}

// A 3-sided tube's rings along a path. `flat` is the side its flat face turns to at the start; `next` is where the last ring's
// tube goes on to, so it is cut on the slant to meet it. `wide` is the width at each point.
function rings(path, flat, wide, next) {
  const pts = next ? [...path, next] : path, dirs = pts.slice(1).map((q, i) => q.clone().sub(pts[i]).normalize());
  let a = flat.clone();
  const out = [];
  path.forEach((c, i) => {
    const before = dirs[Math.max(0, i - 1)], after = dirs[Math.min(i, dirs.length - 1)];
    a.sub(before.clone().multiplyScalar(a.dot(before))).normalize();
    const side = before.clone().cross(a), cut = before.clone().add(after).normalize(), w = wide[i], h = w * Math.sqrt(3) / 2;
    const slide = (v) => v.sub(before.clone().multiplyScalar(v.dot(cut) / before.dot(cut)));
    const at = (x, y) => slide(a.clone().multiplyScalar(x).add(side.clone().multiplyScalar(y)));
    const e = LIFT,
      corners = [at(h / 2 - e, -w / 2), at(h / 2 - e, w / 2), at(-h / 2 - e, 0)], middle = at(h / 6 - e, 0);
    out.push({ at: corners.map((v) => v.clone().add(c)), round: corners.map((v) => { const r = v.clone().sub(middle); return r.sub(cut.clone().multiplyScalar(r.dot(cut))).normalize(); }) });
    a.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(before, after));
  });
  return out;
}
const mirror = (r) => ({ at: r.at.map((v) => V(-v.x, v.y, v.z)), round: r.round.map((v) => V(-v.x, v.y, v.z)) });
// The skin between rings. Shading leans `lean` of the way from round to flat, so few sides look round without false glints.
function skin(mesh, list, rect, along, lean = LEAN) {
  const n = list[0].at.length, [x, y, w, h] = rect;
  const flatOf = (i, k) => { const a = list[i].at[k], b = list[i].at[(k + 1) % n], c = list[i + 1].at[k], f = b.clone().sub(a).cross(c.clone().sub(a)).normalize(); return f.dot(list[i].round[k].clone().add(list[i].round[(k + 1) % n])) < 0 ? f.negate() : f; };
  for (let i = 0; i < list.length - 1; i++) for (let k = 0; k < n; k++) {
    const j = (k + 1) % n, own = flatOf(i, k);
    const near = [i > 0 ? own.clone().add(flatOf(i - 1, k)).normalize() : own, i < list.length - 2 ? own.clone().add(flatOf(i + 1, k)).normalize() : own];
    const nrm = (r, c, f) => list[r].round[c].clone().multiplyScalar(1 - lean).add(f.clone().multiplyScalar(lean)).normalize();
    const uv = (r, c) => uvPx(x + w * (typeof along === "function" ? along(list[r].at[c % n]) : along[r]), y + (h * c) / n);
    mesh.quad([list[i].at[k], list[i].at[j], list[i + 1].at[j], list[i + 1].at[k]], [nrm(i, k, near[0]), nrm(i, j, near[0]), nrm(i + 1, j, near[1]), nrm(i + 1, k, near[1])], [uv(i, k), uv(i, k + 1), uv(i + 1, k + 1), uv(i + 1, k)]);
  }
  return mesh;
}
const lengths = (path) => { const l = [0]; for (let i = 1; i < path.length; i++) l.push(l[i - 1] + path[i].distanceTo(path[i - 1])); return l.map((v) => v / l.at(-1)); };

// A corner turned in `pieces`, the turn shared evenly between the points, keeping to the detailed model's curve
function bend(a, b, c, R, pieces) {
  const u = b.clone().sub(a).normalize(), w = c.clone().sub(b).normalize(), turn = Math.acos(u.dot(w)), step = turn / (pieces + 1), axis = u.clone().cross(w).normalize();
  const legs = Array.from({ length: pieces }, (_, i) => u.clone().applyAxisAngle(axis, step * (i + 1)));
  const sum = legs.reduce((s, v) => s.add(v), V(0, 0, 0)), size = (2 * R * Math.tan(turn / 2) * Math.cos(turn / 2)) / sum.length();   // from tangent point to tangent point
  const out = [b.clone().addScaledVector(u, -R * Math.tan(turn / 2))];
  for (const v of legs) out.push(out.at(-1).clone().addScaledVector(v, size));
  return out;
}

export default function make(step) {
  const treadSides = step === "under" ? 6 : 8;
  const canvas = paint(), map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4;
  const solid = new THREE.MeshStandardMaterial({ map, metalness: 0.55, roughness: 0.4, name: "steel, hard plastic, rubber" });
  const sheet = new THREE.MeshStandardMaterial({ map, metalness: 0.45, roughness: 0.4, alphaTest: 0.3, alphaToCoverage: true, side: THREE.DoubleSide, name: "wire panels" });
  const group = new THREE.Group();
  group.name = "shopping cart";
  const add = (name, mesh, material, to = group) => to.add(Object.assign(new THREE.Mesh(mesh.done(), material), { name }));
  const X = V(1, 0, 0), Y = V(0, 1, 0), Z = V(0, 0, 1), neg = (v) => v.clone().negate();

  // --- The frame. Each side tube is one tube from its bumper's front to the handle, cut on the slant there; the handle runs from
  // one cut to the other. The bumpers and the grip are printed on. ---
  const front = V(FRONT_X, RUN_Y, FRONT_Z), back = V(BACK_X, RUN_Y, BACK_Z), top = V(TOP_X, TOP_Y, TOP_Z);
  const nose = V(NOSE_X, RUN_Y, NOSE_Z);
  const path = [nose, ...bend(nose, back, top, 2 * TUBE, 2), top];
  const right = rings(path, neg(Y), path.map((_, i) => (i === path.length - 1 ? GRIP : TUBE)), V(0, TOP_Y, TOP_Z)), left = right.map(mirror);
  for (const [hand, list] of [["left", left], ["right", right]]) {
    const m = skin(new Mesh(), list, AT.tube, lengths(path));
    m.tri(list[0].at, [Z, Z, Z], [0, 1, 2].map((i) => uvPx(AT.tube[0] + 6 + i * 3, AT.tube[1] + 8 + (i % 2) * 6)));
    add(`side tube ${hand}`, m, solid);
  }
  add("handle bar", skin(new Mesh(), [left.at(-1), right.at(-1)], AT.handle, (q) => 0.5 + q.x / 600), solid);
  const cross = [V(-FRONT_X, RUN_Y, FRONT_Z), V(FRONT_X, RUN_Y, FRONT_Z)];
  add("base front", skin(new Mesh(), rings(cross, neg(Y), [TUBE, TUBE]), AT.frame, [0, 1]), solid);

  // --- The basket: flat see-through panels with the rim and corner wires printed along their edges, and a flat strip on top of the
  // rim, so it is as wide from above as from the side ---
  const on = ([x, y]) => (a, b) => uvPx(x + a * K, y + b * K);
  const sideN = V(NOSE - GATE_Z, 0, BACK_W - FRONT_W).normalize();
  const sides = new Mesh(), sideUV = on(AT.side), L = NOSE - GATE_Z;
  for (const s of [-1, 1]) sides.quad([V(s * BACK_W, FLOOR_B, GATE_Z), V(s * FRONT_W, FLOOR_F, NOSE), V(s * FRONT_W, RIM, NOSE), V(s * BACK_W, RIM, GATE_Z)], V(s * sideN.x, 0, sideN.z),
    [sideUV(0, 0), sideUV(L, FLOOR_F - FLOOR_B), sideUV(L, RIM - FLOOR_B), sideUV(0, RIM - FLOOR_B)]);
  add("basket sides", sides, sheet);
  const floorUV = on(AT.floor);
  add("basket floor", new Mesh().quad([V(-BACK_W, FLOOR_B, GATE_Z), V(BACK_W, FLOOR_B, GATE_Z), V(FRONT_W, FLOOR_F, NOSE), V(-FRONT_W, FLOOR_F, NOSE)], V(0, L, FLOOR_B - FLOOR_F).normalize(),
    [floorUV(0, 0), floorUV(0, 2 * BACK_W), floorUV(L, BACK_W + FRONT_W), floorUV(L, BACK_W - FRONT_W)]), sheet);
  const upright = (z, w, y0, y1, uv, n) => new Mesh().quad([V(-w, y0, z), V(w, y0, z), V(w, y1, z), V(-w, y1, z)], n, [uv(0, 0), uv(2 * w, 0), uv(2 * w, y1 - y0), uv(0, y1 - y0)]);
  add("basket front", upright(NOSE, FRONT_W, FLOOR_F, RIM, on(AT.nosePanel), Z), sheet);
  // The gate's sheet reaches out to the uprights and up to the hinge rod: the rod, the gate's frame and the upper brackets are on it
  add("back gate", upright(GATE_Z, ROD_X, FLOOR_B, ROD_Y + 4, on(AT.gate), neg(Z)), sheet);
  const rim = new Mesh(), w = 6.5, f = mid(AT.frame);
  const outer = [[-BACK_W, GATE_Z], [BACK_W, GATE_Z], [FRONT_W, NOSE], [-FRONT_W, NOSE]], inner = [[-BACK_W + w, GATE_Z + w], [BACK_W - w, GATE_Z + w], [FRONT_W - w, NOSE - w], [-FRONT_W + w, NOSE - w]];
  const out = [[0, 0], [sideN.x, sideN.z], [0, 1], [-sideN.x, sideN.z]].map(([x, z]) => V(x * 0.4, 0.9, z * 0.4).normalize());   // it shades as the round wire's upper side
  outer.forEach((_, i) => { const j = (i + 1) % 4, at = ([x, z]) => V(x, RIM, z); rim.quad([at(outer[i]), at(outer[j]), at(inner[j]), at(inner[i])], out[i], [f(0, 0), f(1, 0), f(1, 1), f(0, 1)]); });
  add("rim wire", rim, sheet);
  const bars = new Mesh();
  for (const s of [-1, 1]) bars.quad([V(s * 286.7, 355, -405.8), V(s * 208, 355, GATE_Z), V(s * 208, 380, GATE_Z), V(s * 286.5, 380, -407.4)], V(s * 0.715, 0, -0.7), [f(0, 0), f(1, 0), f(1, 1), f(0, 1)]);
  add("basket brackets", bars, sheet);

  // --- The child seat, folded up against the gate, and the ad panel behind the handle ---
  const seat = new Mesh(), S = mid(AT.seat);
  seat.quad([V(-172.7, 687.6, -465.4), V(172.7, 687.6, -465.4), V(172.7, 891.7, -465.4), V(-172.7, 891.7, -465.4)], Z, [S(0, 0), S(1, 0), S(1, 1), S(0, 1)]);
  add("child seat", seat, sheet);
  const ad = new Mesh(), [ax, ay, aw, ah] = AT.ad, A = (a, b) => uvPx(ax + aw * a, ay + ah * b);
  for (const [z, s] of [[-500, 1], [-508, -1]]) ad.quad([V(-s * 67.6, 939.3, z), V(s * 67.6, 939.3, z), V(s * 67.6, 1013.5, z), V(-s * 67.6, 1013.5, z)], V(0, 0, s), [A(0, 0), A(1, 0), A(1, 1), A(0, 1)]);
  add("ad panel", ad, sheet);

  // --- Casters: each side of a wheel is a square with a round wheel printed on it, so it is truly round; the tread only
  // fills the space between. The fork is a plate and two bars, all flat. ---
  const pl = whole(AT.plate);
  const T = mid(AT.tread), [cx, cy, cr] = AT.wheel;
  for (const [end, stem, axle, half] of [["front", 454.55, 422.8, 28.3], ["rear", -383.6, -383.6, 12.45]]) for (const [hand, s] of [["left", -1], ["right", 1]]) {
    const x = s * (end === "front" ? FRONT_X : BACK_X), caster = new THREE.Group();
    caster.name = `caster ${end} ${hand}`; const ba = whole(AT[end]); group.add(caster);
    const wheel = new Mesh(), R = WHEEL_R, n = treadSides, r = R + 1;
    for (const q of [-1, 1]) wheel.quad([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => V(x + q * WHEEL_H, R + b * R, axle + a * R)), V(q, 0, 0), [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => uvPx(cx + a * cr, cy + b * cr)));
    for (let i = 0; i < n; i++) {
      const [a, b] = [i - 0.5, i + 0.5].map((v) => { const t = (v / n) * 2 * Math.PI; return V(0, Math.cos(t), Math.sin(t)); }), at = (d, q) => V(x + q * WHEEL_H, R + d.y * r, axle + d.z * r);
      wheel.quad([at(a, -1), at(b, -1), at(b, 1), at(a, 1)], [a, b, b, a], [T(0, 0), T(1, 0), T(1, 1), T(0, 1)]);
    }
    add(`caster wheel ${end} ${hand}`, wheel, sheet, caster);
    const fork = new Mesh(), h = 21.85, hb = 18, zm = (stem + axle) / 2;
    fork.quad([V(x - h, PLATE_Y, stem - 44.45), V(x + h, PLATE_Y, stem - 44.45), V(x + h, PLATE_Y, stem + 44.45), V(x - h, PLATE_Y, stem + 44.45)], Y, [pl(0, 0), pl(1, 0), pl(1, 1), pl(0, 1)]);
    for (const q of [-1, 1]) fork.quad([V(x + q * hb, 48.5, zm - half), V(x + q * hb, 48.5, zm + half), V(x + q * hb, PLATE_Y, zm + half), V(x + q * hb, PLATE_Y, zm - half)], V(q, 0, 0), [ba(0, 0), ba(1, 0), ba(1, 1), ba(0, 1)]);
    add(`caster fork ${end} ${hand}`, fork, sheet, caster);
  }
  return group;
}

// ---------- The picture ----------
const FRAME = "#c3c7cc", RED = "#a8332a", RUBBER = "#6d6e72";
function paint() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = SIZE;
  const ctx = canvas.getContext("2d");
  ctx.translate(0, SIZE); ctx.scale(1, -1);            // drawn from the bottom left, as the UVs are
  const fill = ([x, y, w, h], color, edge = 3) => { ctx.fillStyle = color; ctx.fillRect(x - edge, y - edge, w + 2 * edge, h + 2 * edge); };
  // A wire panel: its own piece of the grid, cut to size, then the thicker wires over it in the panel's millimetres
  const panel = ([x, y], w, h, draw) => {
    ctx.save(); ctx.beginPath(); ctx.rect(x - 2, y - 2, w * K + 4, h * K + 4); ctx.clip(); ctx.translate(x, y); ctx.scale(K, K); draw(); ctx.restore();
  };
  const grid = (x0, y0, x1, y1) => {
    ctx.fillStyle = FRAME;
    for (let a = x0; a <= x1 + 1; a += PITCH) ctx.fillRect(a - WIRE / 2, y0, WIRE, y1 - y0);
    for (let b = y0; b <= y1 + 1; b += PITCH) ctx.fillRect(x0, b - WIRE / 2, x1 - x0, WIRE);
  };
  // A round wire drawn flat: dark edges, a light middle.
  const rod = (x, y, w, h) => {
    const across = w < h, g = across ? ctx.createLinearGradient(x, 0, x + w, 0) : ctx.createLinearGradient(0, y, 0, y + h);
    for (const [t, c] of [[0, "#a4a8ad"], [0.35, "#d6d9dc"], [0.65, "#e9ebed"], [1, "#c3c7cc"]]) g.addColorStop(t, c);
    ctx.fillStyle = g;
    const X0 = Math.round(x * K) / K, Y0 = Math.round(y * K) / K; ctx.fillRect(X0, Y0, Math.round((x + w) * K) / K - X0, Math.round((y + h) * K) / K - Y0);   // whole pixels, for a crisp edge
  };
  const L = NOSE - GATE_Z, H = RIM - FLOOR_B, W = RIM_WIRE, E = 4;
  panel(AT.side, L, H, () => { grid(0, 0, L, H); rod(-E, -E, W + E, H + E); rod(L - W, -E, W + E, H + E); rod(-E, H - W, L + 2 * E, W + E); });
  panel(AT.floor, L, 2 * BACK_W, () => grid(0, BACK_W - 207.87, L, 2 * BACK_W));
  const fh = RIM - FLOOR_F;
  panel(AT.nosePanel, 2 * FRONT_W, fh, () => { grid(FRONT_W - 131.79, 0, 2 * FRONT_W, fh); rod(-E, -E, W + E, fh + E); rod(2 * FRONT_W - W, -E, W + E, fh + E); rod(-E, fh - W, 2 * FRONT_W + 2 * E, W + E); });
  panel(AT.gate, 2 * ROD_X, ROD_Y + 4 - FLOOR_B, () => {
    const x = (v) => v + ROD_X, y = (v) => v - FLOOR_B;
    ctx.save(); ctx.beginPath(); ctx.rect(x(-GATE_X), y(GATE_LOW), 2 * GATE_X, RIM - GATE_LOW); ctx.clip(); grid(x(-GATE_X), y(GATE_LOW), x(GATE_X), y(RIM)); ctx.restore();
    for (const s of [-1, 1]) ctx.clearRect(x(s * 87.94 - 49.97), y(692.63), 99.94, 100);     // the leg holes
    for (const s of [-1, 1]) {
      ctx.fillStyle = FRAME; ctx.fillRect(s < 0 ? -E : x(BACK_W - 2), y(890), ROD_X - BACK_W + 2 + E, RIM - 890);   // the upper brackets
      rod(x(s * 207.87) - 4, -E, W, H + E);            // the corner wire
      rod(x(s * GATE_X) - 4, -E, W, y(ROD_Y) + E);     // the gate's side, up to the rod
    }
    rod(x(-GATE_X), -E, 2 * GATE_X, W + E); rod(x(-BACK_W), y(RIM) - W, 2 * BACK_W, W); rod(-E, y(ROD_Y) - 4, 2 * ROD_X + 2 * E, W + E);
  });
  fill(AT.frame, FRAME); fill(AT.seat, RED); fill(AT.tread, RUBBER);
  // The fork's flat plate and bars, with their thickness drawn as a darker edge
  for (const [rect, line] of [[AT.plate, 2], [AT.front, 2], [AT.rear, 2]]) { fill(rect, "#adb1b6"); fill(rect, FRAME, -line); }
  ctx.fillStyle = "#85898e"; ctx.fillRect(AT.front[0] - 2, AT.front[1] + AT.front[3] - 8, AT.front[2] + 4, 4);   // the gap under a swiveling plate
  // The side tube, front to top: the bumper, then plain steel. The handle: steel ends, the red grip between.
  const [tx, ty, tw, th] = AT.tube, total = 1766;
  fill(AT.tube, FRAME, 4); ctx.fillStyle = "#55575c"; ctx.fillRect(tx - 6, ty - 4, 6 + (tw * 46) / total, th + 8);
  const [hx, hy, hw, hh] = AT.handle, tip = (hw * (300 - 270.4)) / 600;
  fill(AT.handle, FRAME, 4); ctx.fillStyle = RED; ctx.fillRect(hx + tip, hy - 4, hw - 2 * tip, hh + 8);
  const [cx, cy, cr] = AT.wheel, disc = (mm, color) => { ctx.fillStyle = color; ctx.beginPath(); ctx.arc(cx, cy, (mm / WHEEL_R) * cr, 0, 7); ctx.fill(); };
  disc(WHEEL_R, RUBBER); disc(32.7, "#cfd1d4"); disc(8.9, "#55565a");
  const [ax, ay, aw, ah] = AT.ad;
  fill(AT.ad, "#e9e4d6"); ctx.fillStyle = "#1f4f8a"; ctx.fillRect(ax - 3, ay - 3, aw + 6, ah * 0.25 + 3);
  ctx.save(); ctx.translate(ax + aw / 2, ay + ah * 0.62); ctx.scale(1, -1); ctx.fillStyle = RED; ctx.font = `800 ${Math.round(ah * 0.45)}px sans-serif`; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText("PROBE", 0, 0); ctx.restore();
  return canvas;
}
