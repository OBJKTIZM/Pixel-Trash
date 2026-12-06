// Probe: lawn chair. Builds every variant, open and folded flat, and one damage from spec.json, and measures them back.
// Built only from the spec, the shared lists and the map's rules. Each "guess N" is explained in report.md.
import { THREE, resolve, finish, points, canvasTexture, nameParts, point, detailAt } from "../tools/probe.js";

export const damages = ["torn"];   // the one damage this probe builds
export const showcase = ["classic", "wide", "low beach"];

// Triangle steps, in the shared lists' order. Nothing goes down: the rivets are already printed (rule 1); each bend is already one
// piece, the recipe's fewest (rule 2); every tube is already on 6 sides (rule 3); nothing shows through an opening (rule 4); the arm
// rests are hard-edged boxes (rule 5); and there is no main round part (rule 6). Going up, the bends curve in the recipe's three pieces.
export const ladder = {
  down: [],
  up: [
    { rule: 2, what: "the seat frame's and back frame's bends curve in three pieces instead of one", set: { frameBends: 3 } },   // step guess: the frames, seen most, go first
    { rule: 2, what: "the base braces' bends curve in three pieces too", set: { braceBends: 3 } },
  ],
};

const SIDES = 6;                   // shared lists: thin tubes take 6
const rad = THREE.MathUtils.degToRad, deg = THREE.MathUtils.radToDeg;
const V = (x, y, z) => new THREE.Vector3(x, y, z);

// The sheet, in UV terms. guess 20: webbing on the top half, one strip per tube part below, shared left and right.
const UV = {
  "front legs": [0.01, 0.015, 0.99, 0.065], "back legs": [0.01, 0.08, 0.99, 0.13],
  "seat frame": [0.01, 0.145, 0.99, 0.195], "back frame": [0.01, 0.21, 0.99, 0.26],
  "front brace": [0.01, 0.275, 0.99, 0.325], "back brace": [0.01, 0.34, 0.99, 0.39],
  armTop: [0.01, 0.405, 0.6, 0.445], armSide: [0.01, 0.455, 0.6, 0.485],
  broken: [0.9, 0.41, 0.97, 0.47],   // map part 3: a spot for broken edges. Open tube ends use it too.
  seat: [0.01, 0.515, 0.49, 0.985], back: [0.51, 0.515, 0.99, 0.985],
};

// How far a six-sided tube of radius r reaches toward a direction `a` radians away from one of its corners.
const reach = (r, a) => r * Math.max(...[0, 1, 2, 3, 4, 5].map((k) => Math.cos(a - (k * Math.PI) / 3)));

// ---------- Where everything sits, in mm. Side view: z forward, y up, the back pivot at z = 0. ----------
function solve(s, armT) {
  const t = s.tube, r = t / 2, SD = s["seat depth"], SH = s["seat height"], H = s.height, BH = s["back height"];
  const problems = [];
  // guess 3: seat height is the top of the seat frame's front tube. guess 4: seat depth runs from the front of that tube to the back pivot.
  const drop = t;                                   // guess 5: "a little" slope: the seat falls one tube thickness, front to back
  const S1z = SD - r;
  let S1y = SH - r;
  for (let i = 0; i < 4; i++) S1y = SH - reach(r, Math.PI / 2 - Math.atan2(drop, S1z));
  const S2y = S1y - drop;
  // guess 1: back height is the back frame's own length, from the back pivot to the top of its top tube. The lean then follows from the height.
  const L = BH - r;
  let topY = H - r, theta = 0;
  for (let i = 0; i < 5; i++) {
    const c = (topY - S2y) / L;
    if (c > 1) { problems.push("the back can't reach the height, even standing straight up"); return { problems }; }
    theta = Math.acos(c); topY = H - reach(r, theta);
  }
  // guess 7: the front feet spread past the front of the seat by half of (depth - seat depth)
  const a = (s.depth - SD) / 2;
  let g = r, kf = 0;
  for (let i = 0; i < 4; i++) { kf = Math.atan(a / (S1y - g)); g = reach(r, kf); }
  const armTop = (SH + H) / 2, ya = armTop - armT;   // guess 6: the arm rests' top is halfway between seat height and height
  const Bz = S1z - Math.tan(kf) * (ya - S1y);        // front leg top
  const Ez = -Math.tan(theta) * (ya - S2y);          // where the back frame passes the arm rest
  const Dz = (Bz + Ez) / 2;                          // layout: the back leg meets the middle of the arm rest
  const m = Dz / (ya - S2y);                         // guess 8: both legs are straight, so the back foot lands where the line through the back pivot and D meets the ground
  if (m <= 0) problems.push("the back leg would have to lean backward to reach the middle of the arm rest");
  let gb = r;
  for (let i = 0; i < 4; i++) gb = reach(r, Math.atan(Math.abs(m)));
  const Cz = -m * (S2y - gb);
  return {
    problems, t, r, theta, L, drop, ya, armTop, armT,
    A: V(0, g, S1z + a), B: V(0, ya, Bz), C: V(0, gb, Cz), D: V(0, ya, Dz), E: V(0, ya, Ez),
    S1: V(0, S1y, S1z), S2: V(0, S2y, 0), T: V(0, S2y + L * Math.cos(theta), -L * Math.sin(theta)),
  };
}

// The same pieces folded: guess 12. Every piece stands upright and keeps its own length. Two layers of tube, front and back:
// seat and front legs in front, back frame and back legs behind, the arm rests between them.
function folded(o, s) {
  const { r } = o, len = (p, q) => p.distanceTo(q);
  const zA = s["folded thickness"] / 2 - r * Math.sin(Math.PI / 3), zB = -zA;
  const s2h = r + len(o.C, o.S2);
  return {
    ...o, theta: 0, zA, zB,
    A: V(0, r, zA), B: V(0, r + len(o.A, o.B), zA), C: V(0, r, zB), D: V(0, r + len(o.C, o.D), zB),
    S2: V(0, s2h, zB), S1: V(0, s2h + len(o.S2, o.S1), zA), S2seat: V(0, s2h, zA), T: V(0, s2h + o.L, zB),
    armLen: len(o.E, o.B) + 2 * r,
  };
}

// guess 15: which arms each model gets. The spec doesn't tie arms to variants, so the probe walks the pick list in variant order, to build all three.
function armDesign(facts, variant) {
  const designs = String(facts.picks.arms).split(/,\s*(?:or\s+)?/);
  const i = Math.max(0, Object.keys(facts.variants).indexOf(variant));
  return designs[i % designs.length];
}
const armThickness = (design, t) => (design === "aluminum strip" ? 6 : t / 2);   // guess 14

// guess 17: how many straps. As many as fit side by side between the tubes, the leftover shared out as equal gaps.
function straps(span, width) { const n = Math.floor(span / width); return { n, gap: (span - n * width) / n, pitch: span / n, width, span }; }

function buildModel(spec, { variant, state = "open", damage = null, sizes: picks = {}, picks: chosen = {}, switches: flipped = {}, step = 0 }) {
  const detail = damage ? {} : detailAt(ladder, step);   // a damaged build keeps the model as built
  const facts = spec.facts;
  const { sizes: s, material, picks: words } = resolve(facts, variant, picks, { picks: chosen, switches: flipped });
  const named = [];
  const cls = spec.classes[variant]?.class ?? "medium";
  const design = words.arms ?? armDesign(facts, variant);   // a pick given wins over guess 15
  const open = solve(s, armThickness(design, s.tube));
  const isFolded = state === "folded flat";
  const o = isFolded ? folded(open, s) : open;
  const { t, r, ya, armT } = o;
  const W = s["seat width"];
  const Xi = W / 2 - r, Xo = W / 2 + r;   // guess 2: seat width is the outside of the seat frame; the legs sit just outside it
  const bend = 1.6 * t;                    // guess 9: a corner is two angled joints, set back 1.6 tube thicknesses
  const riser = 80;                        // guess 10: each base brace runs 80 mm up into its leg

  const parts = {};
  const add = (name, ...geos) => (parts[name] ||= []).push(...geos);
  const at = (p, x) => V(x, p.y, p.z);
  const towards = (p, q, d) => p.clone().add(q.clone().sub(p).normalize().multiplyScalar(d));
  // A U path's two one-piece bends (the chamfers from c to the corner's set-back) curved in `pieces` pieces through the same ends,
  // with each point's place on the texture taken from the one-piece path, so the strap wraps printed on the tube stay put.
  // step guess: the curve keeps guess 9's set-back of 1.6 tube thicknesses, not the recipe's radius of twice the tube's thickness.
  const curved = (path, corners, pieces) => {
    const len = [0];
    for (let i = 1; i < path.length; i++) len.push(len[i - 1] + path[i].distanceTo(path[i - 1]));
    if (!pieces) return { path, us: null };
    const out = [path[0]], us = [0];
    for (const [i, K] of [[1, corners[0]], [3, corners[1]]]) {   // the chamfers run from point i to point i + 1
      const a = path[i], b = path[i + 1];
      const C = a.clone().add(b).sub(K);   // every corner here is a right angle with equal set-backs, so the curve is a quarter circle round C
      for (let k = 0; k <= pieces; k++) {
        const t = k / pieces, f = (t * Math.PI) / 2;
        out.push(C.clone().add(a.clone().sub(C).multiplyScalar(Math.cos(f))).add(b.clone().sub(C).multiplyScalar(Math.sin(f))));
        us.push((len[i] + (len[i + 1] - len[i]) * t) / len.at(-1));
      }
    }
    out.push(path.at(-1)); us.push(1);
    return { path: out, us };
  };

  // Side frames: legs and base braces
  for (const [legName, braceName, foot, top] of [["front legs", "front brace", o.A, o.B], ["back legs", "back brace", o.C, o.D]]) {
    const up = top.clone().sub(foot).normalize();
    const j = towards(foot, top, riser), c = towards(foot, top, bend);
    const brace = curved([at(j, -Xo), at(c, -Xo), at(foot, -(Xo - bend)), at(foot, Xo - bend), at(c, Xo), at(j, Xo)], [at(foot, -Xo), at(foot, Xo)], detail.braceBends);
    add(braceName, ...sweep(brace.path, { plane: V(1, 0, 0).cross(up).normalize() }, r, UV[braceName], [], brace.us));
    for (const side of [-1, 1]) add(legName, ...sweep([at(j, side * Xo), at(top, side * Xo)], { fixed: V(1, 0, 0) }, r, UV[legName], ["end"]));
  }
  // Seat frame: a U, open at the back. Back frame: an upside-down U.
  const U = (name, root, tip) => {
    const c = towards(tip, root, bend);
    const path = [at(root, -Xi), at(c, -Xi), at(tip, -(Xi - bend)), at(tip, Xi - bend), at(c, Xi), at(root, Xi)];
    const along = tip.clone().sub(root).normalize();
    const u = curved(path, [at(tip, -Xi), at(tip, Xi)], detail.frameBends);
    add(name, ...sweep(u.path, { plane: V(1, 0, 0).cross(along).normalize() }, r, UV[name], ["start", "end"], u.us));
    return path;
  };
  const seatRoot = isFolded ? o.S2seat : o.S2;
  U("seat frame", seatRoot, o.S1);
  U("back frame", o.S2, o.T);

  // Arm rests: guess 13: a flat slab as wide as two tubes (it has to reach both the leg and the back frame), from the front leg to the back frame
  const armX = (side) => (side < 0 ? [-(W / 2 + t), -(W / 2 - t)] : [W / 2 - t, W / 2 + t]);
  for (const side of [-1, 1]) {
    const [x0, x1] = armX(side);
    if (!isFolded) {
      add("arm rests", slab(x0, x1, ya, ya + armT, o.E.z - r, o.B.z + r, "z"));
      if (design === "aluminum strip") add("arm rests", slab(x0, x1, ya + armT - t, ya + armT, o.B.z + r, o.B.z + r + armT, "y"));   // guess 16: bent down at the front
    } else {
      // guess 12: it hangs from the top of the front leg. Where it is longer than that leg, it stands on the ground instead.
      const y1 = Math.max(o.B.y + r, o.armLen);
      add("arm rests", slab(x0, x1, y1 - o.armLen, y1, -armT / 2, armT / 2, "y"));
      if (design === "aluminum strip") add("arm rests", slab(x0, x1, y1, y1 + armT, -armT / 2, t - armT / 2, "z"));
    }
  }

  // Webbing: two flat see-through panels in the middle planes of the two U frames, meeting at the back pivot (guess 18)
  const ww = s["webbing width"], span = W - 2 * t;
  const seatLen = open.S2.distanceTo(open.S1) - r, backLen = open.L - r;
  const down = straps(span, ww), seatAcross = straps(seatLen, ww), backAcross = straps(backLen, ww);
  const panel = (root, tip, len, rect) => {
    const dir = tip.clone().sub(root).normalize();
    const P = (u, v) => root.clone().add(dir.clone().multiplyScalar(v * len)).setX((u - 0.5) * span);
    const UVat = (u, v) => [rect[0] + (rect[2] - rect[0]) * u, rect[1] + (rect[3] - rect[1]) * v];
    return { P, UVat, patch: (u0, u1, v0, v1) => quad([P(u0, v0), P(u1, v0), P(u1, v1), P(u0, v1)], [UVat(u0, v0), UVat(u1, v0), UVat(u1, v1), UVat(u0, v1)]) };
  };
  const seat = panel(seatRoot, o.S1, seatLen, UV.seat), back = panel(o.S2, o.T, backLen, UV.back);
  if (damage === "torn") {
    // guess 21: torn. Three front-to-back straps are gone from the middle of the seat, two with their front halves hanging;
    // two cross straps are gone from the upper back, one hanging from the left tube.
    const first = Math.floor(down.n / 2) - 1, gone = [first, first + 1, first + 2];
    const cu = (i) => (i * down.pitch) / span;
    add("seat webbing", seat.patch(0, cu(first), 0, 1), seat.patch(cu(first + 3), 1, 0, 1));
    for (const i of [gone[0], gone[2]]) {
      const hang = Math.min(0.45 * seatLen, o.S1.y - r - 20), v0 = 1 - hang / seatLen;
      const u0 = cu(i) + down.gap / 2 / span, u1 = cu(i + 1) - down.gap / 2 / span, x = (u) => (u - 0.5) * span;
      const top = o.S1.y, z = o.S1.z;
      add("seat webbing", quad([V(x(u0), top - hang, z - (i === first ? 30 : 5)), V(x(u1), top - hang, z - (i === first ? 30 : 5)), V(x(u1), top, z), V(x(u0), top, z)],
        [seat.UVat(u0, v0), seat.UVat(u1, v0), seat.UVat(u1, 1), seat.UVat(u0, 1)]));
    }
    const row = backAcross.n - 4, cv = (j) => (j * backAcross.pitch) / backLen;
    add("back webbing", back.patch(0, 1, 0, cv(row)), back.patch(0, 1, cv(row + 2), 1));
    const v0 = cv(row) + backAcross.gap / 2 / backLen, v1 = cv(row + 1) - backAcross.gap / 2 / backLen, hang = 0.45 * span;
    // it drops from its end at the left tube and rests on the front of the back: its width turns to run across
    const top = back.P(0, v1).add(V(0, 0, 14)), d = V(20, -Math.cos(o.theta), Math.sin(o.theta)).setX(0).multiplyScalar(hang), w = V(backAcross.width, 0, 0);
    add("back webbing", quad([top, top.clone().add(d), top.clone().add(d).add(w), top.clone().add(w)], [back.UVat(0, v0), back.UVat(0.45, v0), back.UVat(0.45, v1), back.UVat(0, v1)]));
  } else {
    add("seat webbing", seat.patch(0, 1, 0, 1));
    add("back webbing", back.patch(0, 1, 0, 1));
  }

  // guess 11: "the center of the base" (map part 3) is the middle of the ground under the two braces, not of the whole box: the back top overhangs
  const zOf = (name) => parts[name].flatMap((g) => { const p = g.attributes.position; return [...Array(p.count).keys()].map((i) => p.getZ(i)); });
  const bz = [...zOf("front brace"), ...zOf("back brace")];
  const zMid = (Math.min(...bz) + Math.max(...bz)) / 2;

  const texSize = spec.shared.classTable[cls].texture;
  const marks = rivets(open, bend, riser);
  const { texture, canvas } = canvasTexture(texSize, (ctx, n) => paint(ctx, n, { design, down, seatAcross, backAcross, seatLen, backLen, marks, o: open, bend }));
  const { texture: rm } = canvasTexture(texSize, (ctx, n) => paintRM(ctx, n, design));
  rm.colorSpace = THREE.NoColorSpace;
  // guess 22: one texture set (color, and roughness with metalness) on two materials: opaque, and a see-through one for the webbing
  const solid = new THREE.MeshStandardMaterial({ map: texture, roughnessMap: rm, metalnessMap: rm, roughness: 1, metalness: 1, name: "opaque" });
  const web = new THREE.MeshStandardMaterial({ map: texture, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.8, metalness: 0, name: "webbing" });

  const group = new THREE.Group();
  group.name = "lawn chair";
  // The frame's bends and ends (map part 6), from the layout's own corners, each on both sides: a brace's bend at the foot, a leg's top
  // end, the seat frame's ends at the back pivot and bends at the front, the back frame's ends at the pivot and bends at the top.
  const mPt = (p, x) => [x / 1000, p.y / 1000, (p.z - zMid) / 1000];
  if (!damage) group.userData.points = [-1, 1].flatMap((k) => {
    const side = k < 0 ? "left" : "right";
    return [
      point(`front brace bend ${side}`, "front brace", "bend", mPt(o.A, k * Xo)), point(`back brace bend ${side}`, "back brace", "bend", mPt(o.C, k * Xo)),
      point(`front leg end ${side}`, "front legs", "end", mPt(o.B, k * Xo)), point(`back leg end ${side}`, "back legs", "end", mPt(o.D, k * Xo)),
      point(`seat frame end ${side}`, "seat frame", "end", mPt(seatRoot, k * Xi)), point(`seat frame bend ${side}`, "seat frame", "bend", mPt(o.S1, k * Xi)),
      point(`back frame end ${side}`, "back frame", "end", mPt(o.S2, k * Xi)), point(`back frame bend ${side}`, "back frame", "bend", mPt(o.T, k * Xi)),
    ];
  });
  for (const [name, geos] of Object.entries(parts)) {
    const g = merge(geos);
    g.translate(0, 0, -zMid); g.scale(0.001, 0.001, 0.001);
    group.add(Object.assign(new THREE.Mesh(g, name.endsWith("webbing") ? web : solid), { name }));
  }

  return {
    group, canvas, texSize, named, material, sizes: s, state, design,
    strapMM: down.width, counts: { down: down.n, seatAcross: seatAcross.n, backAcross: backAcross.n },
    lean: deg(open.theta), armTop: open.armTop,
    frontUV: [(UV.seat[0] + UV.seat[2]) / 2, UV.seat[1] + 0.97 * (UV.seat[3] - UV.seat[1])], frontMesh: "seat webbing",
  };
}

// ---------- Geometry (all in mm) ----------

// A six-sided tube run along a path. Corners are mitred. `plane` is the normal of a flat path (corners keep their thickness
// and a corner of the hexagon lies in that plane, so widths measure at the corners); `fixed` pins a corner to that axis.
function sweep(path, mode, r, rect, caps, us = null) {
  const len = [0];
  for (let i = 1; i < path.length; i++) len.push(len[i - 1] + path[i].distanceTo(path[i - 1]));
  const total = len.at(-1);
  const rings = path.map((p, i) => {
    const tin = i > 0 ? p.clone().sub(path[i - 1]).normalize() : null, tout = i < path.length - 1 ? path[i + 1].clone().sub(p).normalize() : null;
    const t = (tin && tout ? tin.clone().add(tout) : (tin || tout).clone()).normalize();
    const e1 = mode.fixed ? mode.fixed.clone() : mode.plane.clone().cross(t).normalize();
    const e2 = t.clone().cross(e1).normalize();
    const turn = tin && tout ? 1 / Math.max(0.3, t.dot(tin)) - 1 : 0;
    const bendAxis = turn ? (mode.fixed ? null : mode.plane.clone().cross(t).normalize()) : null;
    const ring = [];
    for (let j = 0; j <= SIDES; j++) {
      const a = (j / SIDES) * Math.PI * 2;
      const off = e1.clone().multiplyScalar(r * Math.cos(a)).add(e2.clone().multiplyScalar(r * Math.sin(a)));
      if (bendAxis) off.add(bendAxis.clone().multiplyScalar(off.dot(bendAxis) * turn));
      ring.push(p.clone().add(off));
    }
    return { p, t, ring };
  });
  const pos = [], uv = [], idx = [];
  rings.forEach((g, i) => g.ring.forEach((v, j) => { pos.push(v.x, v.y, v.z); uv.push(rect[0] + (rect[2] - rect[0]) * (us ? us[i] : len[i] / total), rect[1] + (rect[3] - rect[1]) * (j / SIDES)); }));
  const k = (i, j) => i * (SIDES + 1) + j;
  for (let i = 0; i < rings.length - 1; i++) for (let j = 0; j < SIDES; j++) idx.push(k(i, j), k(i, j + 1), k(i + 1, j), k(i, j + 1), k(i + 1, j + 1), k(i + 1, j));
  const out = [geometry(pos, uv, idx)];
  finish(out);
  for (const end of caps) {   // an open tube end: a flat face, dark, on the broken-edge spot
    const g = end === "start" ? rings[0] : rings.at(-1);
    const [bu, bv] = [(UV.broken[0] + UV.broken[2]) / 2, (UV.broken[1] + UV.broken[3]) / 2];
    const p = [], u = [], ix = [];
    g.ring.slice(0, SIDES).forEach((v, j) => { p.push(v.x, v.y, v.z); const a = (j / SIDES) * Math.PI * 2; u.push(bu + 0.03 * Math.cos(a), bv + 0.025 * Math.sin(a)); });
    for (let j = 1; j < SIDES - 1; j++) end === "start" ? ix.push(0, j + 1, j) : ix.push(0, j, j + 1);
    const cap = geometry(p, u, ix); cap.computeVertexNormals(); out.push(cap);
  }
  return out;
}

function geometry(pos, uv, idx) {
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  return g;
}

function quad(corners, uvs) {
  const g = geometry(corners.flatMap((v) => [v.x, v.y, v.z]), uvs.flat(), [0, 1, 2, 0, 2, 3]);
  g.computeVertexNormals();
  return g;
}

// A box. `long` is the axis the slab runs along; its two broad faces use the arm top spot, the others the arm side spot.
function slab(x0, x1, y0, y1, z0, z1, long) {
  const g = new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0);
  g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
  const p = g.attributes.position, uv = g.attributes.uv;
  const broad = long === "z" ? [2, 3] : [4, 5];   // BoxGeometry faces: +x, -x, +y, -y, +z, -z, four corners each
  for (let f = 0; f < 6; f++) for (let c = 0; c < 4; c++) {
    const i = f * 4 + c, rect = broad.includes(f) ? UV.armTop : UV.armSide;
    const u = uv.getX(i), v = uv.getY(i);
    const along = long === "z" ? (p.getZ(i) - z0) / (z1 - z0) : (p.getY(i) - y0) / (y1 - y0);
    const across = broad.includes(f) ? (p.getX(i) - x0) / (x1 - x0) : (f < 2 ? (long === "z" ? v : u) : v);
    uv.setXY(i, rect[0] + (rect[2] - rect[0]) * along, rect[1] + (rect[3] - rect[1]) * across);
  }
  return g;
}

function merge(geos) {
  const pos = [], nor = [], uv = [], idx = [];
  for (const g of geos) {
    const base = pos.length / 3;
    pos.push(...g.attributes.position.array); nor.push(...g.attributes.normal.array); uv.push(...g.attributes.uv.array);
    idx.push(...Array.from(g.index.array, (i) => i + base));
  }
  const m = geometry(pos, uv, idx);
  m.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  return m;
}

// ---------- Texture ----------

// guess 19: the rivets are too small for the mesh (shared lists' thin-part limit), so each is a dot printed on its tube.
function rivets(o, bend, riser) {
  const d = (p, q) => p.distanceTo(q);
  const legF = d(o.A, o.B) - riser, legB = d(o.C, o.D) - riser;
  return {
    "front legs": [(d(o.A, o.S1) - riser) / legF, 0.985],
    "back legs": [(d(o.C, o.S2) - riser) / legB, 0.985],
    "seat frame": [0.008, 0.992],
    "back frame": [0.008, 0.992],
  };
}

function paint(ctx, n, { design, down, seatAcross, backAcross, seatLen, backLen, marks, o, bend }) {
  // guess 23: tint colors are placeholders. Down straps alternate green and yellow, cross straps are off-white.
  const tint = { frame: "#c3c7ca", down: ["#2f6e52", "#d8b13c"], across: "#e9e5d8", arms: { plastic: "#2f5f7a", wood: "#8c6b46", "aluminum strip": "#a9adb1" } };
  const px = (rect) => [rect[0] * n, rect[1] * n, (rect[2] - rect[0]) * n, (rect[3] - rect[1]) * n];
  const fill = (color, rect, grow = 5) => { const [x, y, w, h] = px(rect); ctx.fillStyle = color; ctx.fillRect(x - grow, y - grow, w + 2 * grow, h + 2 * grow); };
  for (const k of ["front legs", "back legs", "seat frame", "back frame", "front brace", "back brace"]) fill(tint.frame, UV[k]);
  fill(tint.arms[design], UV.armTop); fill(tint.arms[design], UV.armSide);
  if (design === "wood") { ctx.strokeStyle = "#6a4d30"; ctx.lineWidth = 1.5; for (const rect of [UV.armTop, UV.armSide]) { const [x, y, w, h] = px(rect); for (let i = 1; i < 6; i++) { ctx.beginPath(); ctx.moveTo(x, y + (h * i) / 6); ctx.bezierCurveTo(x + w * 0.3, y + (h * i) / 6 + 4, x + w * 0.7, y + (h * i) / 6 - 4, x + w, y + (h * i) / 6); ctx.stroke(); } } }
  fill("#33363a", UV.broken);

  // Strap wraps: "wrapped round the tubes". Each strap's color is printed round the tube it wraps.
  const wrap = (part, from, to, color) => { const [x, y, w, h] = px(UV[part]); ctx.fillStyle = color; ctx.fillRect(x + w * Math.max(0, from), y, w * (Math.min(1, to) - Math.max(0, from)), h); };
  for (const [part, across, root, tip] of [["seat frame", seatAcross, o.S2, o.S1], ["back frame", backAcross, o.S2, o.T]]) {
    const side = root.distanceTo(tip) - bend, corner = Math.hypot(bend, bend), bar = 2 * (down.span / 2 + o.r - bend);
    const total = 2 * side + 2 * corner + bar;
    for (let j = 0; j < across.n; j++) {
      const s0 = j * across.pitch + across.gap / 2, s1 = s0 + across.width;
      if (s0 >= side) continue;
      wrap(part, s0 / total, Math.min(s1, side) / total, tint.across);
      wrap(part, 1 - Math.min(s1, side) / total, 1 - s0 / total, tint.across);
    }
    for (let i = 0; i < down.n; i++) {
      const x0 = -down.span / 2 + i * down.pitch + down.gap / 2, x1 = x0 + down.width, lim = bar / 2;
      const a = Math.max(-lim, x0), b = Math.min(lim, x1);
      if (b > a) wrap(part, (side + corner + lim + a) / total, (side + corner + lim + b) / total, tint.down[i % 2]);
    }
  }
  for (const [part, list] of Object.entries(marks)) { const [x, y, w, h] = px(UV[part]); ctx.fillStyle = "#64686c"; for (const u of list) for (const v of [0, 0.5, 1]) { ctx.beginPath(); ctx.arc(x + w * u, y + h * v, 5, 0, 7); ctx.fill(); } }

  // The woven panels: transparent where no strap lies, checked where they cross
  for (const [rect, len, across] of [[UV.seat, seatLen, seatAcross], [UV.back, backLen, backAcross]]) {
    const [x, y, w, h] = px(rect), sx = w / down.span, sy = h / len;
    ctx.clearRect(x - 5, y - 5, w + 10, h + 10);
    const box = (color, mx, my, mw, mh) => { ctx.fillStyle = color; ctx.fillRect(x + mx * sx, y + my * sy, mw * sx, mh * sy); };
    for (let j = 0; j < across.n; j++) box(tint.across, 0, j * across.pitch + across.gap / 2, down.span, across.width);
    for (let i = 0; i < down.n; i++) box(tint.down[i % 2], i * down.pitch + down.gap / 2, 0, down.width, len);
    for (let i = 0; i < down.n; i++) for (let j = 0; j < across.n; j++) {
      const mx = i * down.pitch + down.gap / 2, my = j * across.pitch + across.gap / 2;
      if ((i + j) % 2) { box(tint.across, mx - down.gap / 2, my, down.pitch, across.width); box("rgba(0,0,0,0.28)", mx - down.gap / 2, my, down.pitch, 3); box("rgba(0,0,0,0.28)", mx - down.gap / 2, my + across.width - 3, down.pitch, 3); }
      else { box("rgba(0,0,0,0.28)", mx, my, 3, across.width); box("rgba(0,0,0,0.28)", mx + down.width - 3, my, 3, across.width); }
    }
    // cut the corner holes between neighboring straps back out
    for (let i = 0; i <= down.n; i++) for (let j = 0; j <= across.n; j++) ctx.clearRect(x + (i * down.pitch - down.gap / 2) * sx, y + (j * across.pitch - across.gap / 2) * sy, down.gap * sx, across.gap * sy);
  }
}

// Roughness in green, metalness in blue, on the same layout
function paintRM(ctx, n, design) {
  const set = (rect, rough, metal) => { ctx.fillStyle = `rgb(0,${Math.round(rough * 255)},${Math.round(metal * 255)})`; ctx.fillRect(rect[0] * n - 5, rect[1] * n - 5, (rect[2] - rect[0]) * n + 10, (rect[3] - rect[1]) * n + 10); };
  set([0, 0, 1, 0.4], 0.42, 0.8);
  const arms = { plastic: [0.55, 0], wood: [0.8, 0], "aluminum strip": [0.42, 0.8] }[design];
  set(UV.armTop, ...arms); set(UV.armSide, ...arms); set(UV.broken, 0.9, 0.2);
}

// ---------- Measuring ----------

// Measures the sizes the spec names, from the mesh. Strap width is printed, so it comes from the print.
export function measure(model) {
  const { group, state } = model;
  const mm = (name) => {
    const seen = new Map();
    for (const p of points(group, name && ((m) => m.name === name))) seen.set(`${p.x.toFixed(6)},${p.y.toFixed(6)},${p.z.toFixed(6)}`, V(p.x * 1000, p.y * 1000, p.z * 1000));
    return [...seen.values()];
  };
  const span = (P, k) => Math.max(...P.map((p) => p[k])) - Math.min(...P.map((p) => p[k]));
  const mean = (P) => P.reduce((a, p) => a.add(p), V(0, 0, 0)).divideScalar(P.length);
  const all = mm(null), seat = mm("seat frame"), back = mm("back frame");
  const tube = span(mm("front legs").filter((p) => p.x > 0), "x");
  const out = {};
  const W = span(seat, "x");
  out["seat width"] = { value: W, part: "seat frame" };
  out.tube = { value: tube, part: "front legs" };
  out["webbing width"] = { value: model.strapMM, part: "printed" };
  // back height: from the back frame's feet to the top of its top tube, along the frame
  const feet = mean(back.filter((p) => p.y < Math.min(...back.map((q) => q.y)) + tube));
  const topBar = mean(back.filter((p) => p.y > Math.max(...back.map((q) => q.y)) - 4 * tube && Math.abs(p.x) < W / 2 - 1.6 * tube));
  const u = topBar.clone().sub(feet).setX(0).normalize();
  out["back height"] = { value: Math.max(...back.map((p) => p.clone().sub(feet).dot(u))), part: "back frame" };
  if (state === "folded flat") {
    out["folded height"] = { value: Math.max(...all.map((p) => p.y)), part: "whole" };
    out["folded thickness"] = { value: span(all, "z"), part: "whole" };
  } else {
    out["seat height"] = { value: Math.max(...seat.map((p) => p.y)), part: "seat frame" };
    const end = mean(seat.filter((p) => p.z < Math.min(...seat.map((q) => q.z)) + tube / 2));
    out["seat depth"] = { value: Math.max(...seat.map((p) => p.z)) - end.z, part: "seat frame" };
    out.height = { value: Math.max(...all.map((p) => p.y)), part: "whole" };
    out.depth = { value: span(all, "z"), part: "whole" };
    out["footprint, base braces front to back"] = { value: +span([...mm("front brace"), ...mm("back brace")], "z").toFixed(1) };
    out["back lean from upright, degrees"] = { value: +model.lean.toFixed(1) };
    out["arm rest top"] = { value: +model.armTop.toFixed(1) };
  }
  out["outside width"] = { value: +span(all, "x").toFixed(1) };
  out.arms = { value: model.design };
  out["straps: front to back, across the seat, across the back"] = { value: `${model.counts.down}, ${model.counts.seatAcross}, ${model.counts.backAcross}` };
  return out;
}

// Checks one corner of the ranges for parts that can't fit together. Used by the range test.
export function fits(spec, picks) {
  const { sizes: s } = resolve(spec.facts, null, picks);
  const armT = armThickness("plastic", s.tube);
  const o = solve(s, armT);
  if (!o.A) return o.problems;
  const problems = [...o.problems];
  const f = folded(o, s);
  const tallest = Math.max(f.T.y + f.r, f.S1.y + f.r, f.B.y + armT, f.D.y + armT);
  if (tallest > s["folded height"] + 1) problems.push(`folds ${Math.round(tallest - s["folded height"])} mm taller than the folded height`);
  if (tallest < s["folded height"] - 1) problems.push(`folds ${Math.round(s["folded height"] - tallest)} mm shorter than the folded height`);
  if (s["folded thickness"] - 4 * s.tube * Math.sin(Math.PI / 3) < armT) problems.push("no room for the arm rests between the two folded layers of tube");
  if (f.B.y + f.r - f.armLen < 0) problems.push("the folded arm rest reaches below the ground");
  if (o.theta > rad(45)) problems.push(`the back has to lean ${Math.round(deg(o.theta))} degrees from upright to be that low`);
  return problems;
}

// Named parts, by the layout's lines and the part phrases. Both seat and back webbing are the webbing.
const PART_OF = (n) => {
  if (n === "front brace" || n === "back brace") return ["base brace", n];
  if (n === "arm rests") return "arm rest";
  if (/webbing$/.test(n)) return "webbing";
  return n;
};

export function build(spec, options) {
  const model = buildModel(spec, options);
  nameParts(model.group, PART_OF);
  return model;
}
