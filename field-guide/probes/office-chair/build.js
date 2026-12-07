// Probe: office chair, first round on draft 0.2, quick checks on drafts 0.3 and 0.4. Builds every variant, state and two damages from
// spec.json (format 7), and measures them back. Built only from the spec, the shared lists, the builder notes, the map (parts 3, 5 and 6), the template,
// the tube frame recipe (the spec's recipe line) and the panel box recipe's steps 1 and 2 (borrowed by the cushions, map part 5).
// Each "guess N" is explained in the report; step guesses are marked "step guess:".
// Axes: +Z is where you sit down (map part 3), +Y up. All numbers in this file are mm until a mesh is made.
import { THREE, resolve, canvasTexture, nameParts, pathPoints, detailAt, marker } from "../tools/probe.js";

export const damages = ["bent", "snapped"];
export const showcase = ["task chair", "high-back executive", "mesh back"];

// Picks when the browser sends none: a pick's default is its first option (template).
export const options = { arms: "t-arms", upholstery: "fabric", base: "black plastic" };

// Triangle steps, in the builder notes' order. Rule 3 has no small round part but the tilt knob, which rule 1 takes first.
// Rule 4 has no inside. Rule 6 can't go down: the wheels (a must-have, so a main round part), hub, column and cover are on the
// class's lowest count, 12. The seat and back rounds are sizes the mesh carries, so rule 5 stops at one bevel and never goes hard.
export const ladder = {
  down: [
    { rule: 1, what: "the tilt knob and lift lever move into the texture, printed over the mechanism", set: { small: false } },   // step guess: both are small fixed details, not must-haves
    { rule: 2, what: "each bend of the spine and arms goes to one piece", set: { bends: "one" } },
    { rule: 5, what: "the cushions' rounded edges and corners go to two pieces", set: { roundSteps: 2 } },
    { rule: 5, what: "the cushions' rounded edges and corners go to one flat bevel", set: { roundSteps: 1 } },
  ],
  up: [
    { rule: 6, what: "the wheels, hub, column and cover go to the class's top count, 16", set: { sides: "top" } },
    { rule: 5, what: "the cushions' rounded edges and corners go to four pieces", set: { roundSteps: 4 } },
    { rule: 2, what: "each bend of the legs, spine and arms gets a ring each side of its middle", set: { bends: "more" } },
    { rule: 3, what: "the tilt knob goes from 8 sides to 12", set: { knobSides: 12 } },
  ],
};

// ---------- Fixed numbers (mm) ----------
const CASTER = 50;     // the shared lists: a twin-wheel caster's default diameter
const GAP = 5;         // the tube frame recipe: "just" is about 5 mm, edge to edge
const SHELL = 12;      // the spec: each shell about 12 mm thick
const MECH = 60;       // the spec: the mechanism 60 mm tall
const KNOB = 65;       // the spec: the shared knob at 65 mm, about half as deep as wide (shared lists)
const PAD = { len: 250, wide: 75, thick: 25 };   // the spec (draft 0.3): a t-arm's pad 250 long, 75 wide and 25 thick
const LUMBAR = { tall: 80, thick: 12 };          // the spec (draft 0.3): the lumbar pad 80 mm tall and 12 thick
const KEEP = 30;       // the spec (draft 0.3): raised, the column keeps at least 30 mm inside the cover and hub
const HOOD_R = (CASTER / 2 + 2) / Math.cos(Math.PI / 8);   // guess 27: the caster hood's half round in four pieces, its flats 2 mm clear of the wheels

// ---------- The texture layout (guess 17): upholstery tops in the top half, the rest below ----------
const T = {
  seatTop: [0.01, 0.51, 0.49, 0.99], backTop: [0.51, 0.51, 0.99, 0.99],
  seatSide: [0.01, 0.43, 0.49, 0.49], backSide: [0.51, 0.43, 0.99, 0.49],
  seatShellSide: [0.01, 0.39, 0.49, 0.415], backShellSide: [0.51, 0.39, 0.99, 0.415],
  seatShellBottom: [0.01, 0.27, 0.24, 0.37], backShellBottom: [0.26, 0.27, 0.49, 0.37],
  legs: [0.51, 0.27, 0.74, 0.37], hub: [0.76, 0.27, 0.86, 0.31], cover: [0.88, 0.27, 0.99, 0.37],
  column: [0.01, 0.15, 0.12, 0.25], steel: [0.14, 0.15, 0.35, 0.25], armBar: [0.37, 0.15, 0.58, 0.25], armPad: [0.6, 0.15, 0.8, 0.25],
  knob: [0.82, 0.15, 0.9, 0.19], lever: [0.92, 0.15, 0.99, 0.25],
  tread: [0.01, 0.02, 0.1, 0.12], hood: [0.12, 0.02, 0.22, 0.12], stem: [0.24, 0.02, 0.28, 0.12], lumbar: [0.3, 0.02, 0.45, 0.12],
  frame: [0.47, 0.02, 0.62, 0.12], broken: [0.88, 0.02, 0.98, 0.12],
};
const WHEEL = [0.73, 0.07, 0.045];   // polar: a wheel's outer face
const HUBCAP = [[0.785, 0.345, 0.022], [0.835, 0.345, 0.022]], KNOBCAP = [0.86, 0.22, 0.028];   // polar: the hub's and knob's caps
export const brokenSpot = T.broken;

// ---------- Tints (format 7) ----------
// A color comes in `tints` first, then among the picks by its zone's name unless a pick has that name (upholstery is both a pick
// and a zone, so its color comes only in `tints`), then the variant's own tints, then the object's. guess 18: placeholder shades.
const COLOR = { "charcoal gray": "#3d3f44", black: "#1f2023", "navy blue": "#25324f", burgundy: "#5b2230", brown: "#523a29", gray: "#6d6f73", "pale yellow": "#e6d79c", orange: "#d48a3c" };
function tintsOf(facts, variant, picks = {}, tints = {}) {
  const own = { ...(facts.tints || {}), ...(facts.variants?.[variant]?.tints || {}) }, out = {};
  for (const [zone, words] of Object.entries(own)) {
    const word = tints[zone] ?? (facts.picks?.[zone] == null ? picks[zone] : undefined) ?? String(words).split(/\s+or\s+|,\s*/)[0].trim();
    out[zone] = COLOR[word] ?? (/^#[0-9a-f]{6}$/i.test(word) ? word : "#888888");
  }
  return out;
}

// ---------- Everything the sizes decide, without geometry. Used by the build and by fits(). ----------
const rad = (d) => (d * Math.PI) / 180;
function plan(s) {
  // Draft 0.4: the twin caster's hood a half round 2 mm clear of the wheels above. guess 27: the hood is one thin face in four
  // pieces, its flats 2 mm clear of the wheel's corners, so its top, a corner, where the leg's tip sits, is 54.2 mm up, not the
  // shared lists' "about 1.2 diameters" (60)
  const t = s.tube, barT = s["bar thickness"], w = s["leg width"], Dc = CASTER, cTop = Dc / 2 + HOOD_R;   // draft 0.3: the flat bars' own thickness
  const Rtip = s["base diameter"] / 2;            // the spec (draft 0.3): twice the reach from the middle to a leg tip's outer end
  const hubTop = cTop + s["hub height"];          // the spec: the hub height is from the tips' undersides; the casters' tops meet them
  const hubR = 1.2 * w, hubBot = cTop;            // the spec (draft 0.3): the hub 2.4 leg widths across, from the tips' undersides up
  const T0 = s["seat thickness"], W = s["seat width"], D = s["seat depth"];
  const colTop = s["seat height"] - MECH - T0;    // the spec: the column is what the seat height leaves
  const shellTop = colTop + MECH + SHELL;
  const H = T0 - SHELL, yE = shellTop + H;        // draft 0.3: a plain slab, its top flat, so the seat thickness is the same everywhere
  const seatR = Math.min(s["seat round"], H);     // a round taller than the cushion's side would stop at the side; draft 0.3 never asks it
  const BT = s["back thickness"], BH = BT - SHELL, backR = Math.min(s["back round"], BH);
  const BW = s["back width"], L = rad(s["back lean"]), cL = Math.cos(L), sL = Math.sin(L);
  const U = [0, cL, -sL], N = [0, sL, cL];
  // The seat's top at its back edge is its flat top (draft 0.3); the back gap runs up to the back's lowest point
  const footY = yE + s["back gap"], topY = s["seat height"] + s["back height"];
  const ySp = colTop + MECH - barT / 2;           // the spine runs back under the shell, its top on the shell's underside
  const C = [0, ySp, -D / 2 - GAP - barT / 2];    // where it turns up: just behind the seat's back edge, edge to edge
  const uf = (footY - C[1] - (barT / 2) * sL) / cL;
  const O = [0, C[1] + (barT / 2) * N[1] + uf * U[1], C[2] + (barT / 2) * N[2] + uf * U[2]];   // the back's foot, on its back face
  const armTop = s["seat height"] + s["arm height"], xa = W / 2 + GAP + barT / 2;
  // The column runs from the hub's bottom, through the hub, to the mechanism (draft 0.3): as built, all of it is inside the cover
  // and hub, and raised it slides up by the lift.
  return { t, barT, w, Dc, cTop, Rtip, hubTop, hubR, hubBot, T: T0, W, D, colTop, shellTop, H, yE, seatR, BT, BH, backR, BW, L, cL, sL, U, N,
    footY, topY, ySp, C, uf, O, armTop, xa, colLen: colTop - hubBot };
}

// ---------- Triangle soup: each corner is [x, y, z, u, v] in mm ----------
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const normalOf = (t) => cross(sub(t[1], t[0]), sub(t[2], t[0]));
const inRect = ([u0, v0, u1, v1], a, b) => [u0 + (u1 - u0) * a, v0 + (v1 - v0) * b];
const add3 = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
function tri(out, a, b, c, want) {
  const t = [a, b, c], n = normalOf(t);
  if (Math.hypot(...n) < 1e-6) return;   // empty triangles are dropped
  out.push(want && dot(n, want) < 0 ? [a, c, b] : t);
}
function quad(out, a, b, c, d, want) { tri(out, a, b, c, want); tri(out, a, c, d, want); }

// A box, each face filling `rect`. `skip` leaves faces out.
function boxSoup(out, [x0, x1], [y0, y1], [z0, z1], rect, skip = []) {
  const f = (name, pts, want) => { if (skip.includes(name)) return; const uv = [[0, 0], [1, 0], [1, 1], [0, 1]]; quad(out, ...pts.map((p, i) => [...p, ...inRect(rect, ...uv[i])]), want); };
  f("front", [[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], [0, 0, 1]);
  f("back", [[x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0]], [0, 0, -1]);
  f("top", [[x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]], [0, 1, 0]);
  f("bottom", [[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]], [0, -1, 0]);
  f("right", [[x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1]], [1, 0, 0]);
  f("left", [[x0, y0, z0], [x0, y1, z0], [x0, y1, z1], [x0, y0, z1]], [-1, 0, 0]);
}

// A spun profile (borrowed by wheels and casters, tube frame step 5): `prof` is [radius, along the axis], walked out across a
// bottom, up a side and in across a top. Axis "y" (upright) or "x" (a wheel's axle). `polar` maps it flat, `rect` wraps it.
function spinSoup(out, prof, sides, c, axis, { rect, polar, shrink = 1 }) {
  const len = [0];
  for (let i = 1; i < prof.length; i++) len.push(len[i - 1] + Math.hypot(prof[i][0] - prof[i - 1][0], prof[i][1] - prof[i - 1][1]));
  const total = len.at(-1) || 1, rMax = Math.max(...prof.map((p) => p[0])) || 1, ax = axis === "y" ? [0, 1, 0] : [1, 0, 0];
  const ang = (j) => (j / sides - 0.5) * Math.PI * 2;
  const P = (r, h, a) => (axis === "y" ? [c[0] + r * Math.sin(a), c[1] + h, c[2] + r * Math.cos(a)] : [c[0] + h, c[1] + r * Math.cos(a), c[2] + r * Math.sin(a)]);
  const UV = (i, j) => { if (rect) return inRect(rect, j / sides, len[i] / total); const [cu, cv, R] = polar, k = (R * shrink * prof[i][0]) / rMax; return [cu + Math.sin(ang(j)) * k, cv + Math.cos(ang(j)) * k]; };
  for (let i = 0; i < prof.length - 1; i++) {
    const [r0, h0] = prof[i], [r1, h1] = prof[i + 1], n2 = [h1 - h0, -(r1 - r0)];
    for (let j = 0; j < sides; j++) {
      const am = (ang(j) + ang(j + 1)) / 2, radial = axis === "y" ? [Math.sin(am), 0, Math.cos(am)] : [0, Math.cos(am), Math.sin(am)];
      quad(out, [...P(r0, h0, ang(j)), ...UV(i, j)], [...P(r0, h0, ang(j + 1)), ...UV(i, j + 1)], [...P(r1, h1, ang(j + 1)), ...UV(i + 1, j + 1)], [...P(r1, h1, ang(j)), ...UV(i + 1, j)],
        radial.map((v, k) => v * n2[0] + ax[k] * n2[1]));
    }
  }
}

// A path with each corner curved round R (tube frame recipe: a right angle in three pieces, a shallower bend in fewer, never less
// than one). step guess: going down a bend is one piece; going up it gets a ring each side of its middle (two more pieces).
function rounded(path, R, bends, closed = false) {
  const P = path.map((p) => new THREE.Vector3(...p)), n = P.length, out = [];
  for (let i = 0; i < n; i++) {
    if (!closed && (i === 0 || i === n - 1)) { out.push(P[i]); continue; }
    const a = P[(i - 1 + n) % n], b = P[i], c = P[(i + 1) % n];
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
  return out.map((v) => v.toArray());
}

// Sweeps a cross-section along a path (tube frame step 2), with mitred joints and flat end caps. `side` is the section's first
// axis at the start. `scales` gives each path point's size (a leg narrowing to its tip). `endRect` maps the last cap apart.
function sweepSoup(out, pathArr, profile, sideArr, rect, { closed = false, scales = null, caps = [true, true], endRect = null } = {}) {
  const path = pathArr.map((p) => new THREE.Vector3(...p)), n = path.length, segs = closed ? n : n - 1, m = profile.length;
  const dirs = Array.from({ length: segs }, (_, i) => path[(i + 1) % n].clone().sub(path[i]).normalize());
  const frames = [];
  let a = new THREE.Vector3(...sideArr);
  dirs.forEach((d, i) => {
    if (i) a.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(dirs[i - 1], d));
    a = a.clone().sub(d.clone().multiplyScalar(a.dot(d))).normalize();
    frames.push([a.clone(), d.clone().cross(a)]);
  });
  const ringAt = (i) => {
    const sIn = closed ? (i - 1 + segs) % segs : Math.max(0, i - 1), sOut = closed ? i % segs : Math.min(i, segs - 1);
    const s0 = closed ? sOut : i === 0 ? 0 : sIn, d = dirs[s0], [pp, qq] = frames[s0];
    const nrm = !closed && (i === 0 || i === n - 1) ? d : dirs[sIn].clone().add(dirs[sOut]).normalize();
    const k = scales ? scales[i] : 1;
    return profile.map(([x, y]) => { const off = pp.clone().multiplyScalar(x * k).add(qq.clone().multiplyScalar(y * k)); return path[i].clone().add(off).sub(d.clone().multiplyScalar(off.dot(nrm) / d.dot(nrm))); });
  };
  const idx = Array.from({ length: closed ? n + 1 : n }, (_, i) => i % n), rings = idx.map(ringAt);
  const len = [0];
  for (let i = 1; i < idx.length; i++) len.push(len[i - 1] + path[idx[i]].distanceTo(path[idx[i - 1]]));
  for (let i = 0; i < rings.length - 1; i++) {
    const mid = path[idx[i]].clone().add(path[idx[i + 1]]).multiplyScalar(0.5);
    for (let k = 0; k < m; k++) {
      const A = rings[i][k], B = rings[i][(k + 1) % m], Cc = rings[i + 1][(k + 1) % m], Dd = rings[i + 1][k];
      const want = A.clone().add(B).add(Cc).add(Dd).multiplyScalar(0.25).sub(mid).toArray();
      const uv = (r, q) => inRect(rect, len[r] / len.at(-1), q / m);
      quad(out, [...A.toArray(), ...uv(i, k)], [...B.toArray(), ...uv(i, k + 1)], [...Cc.toArray(), ...uv(i + 1, k + 1)], [...Dd.toArray(), ...uv(i + 1, k)], want);
    }
  }
  if (!closed) {
    const faces = THREE.ShapeUtils.triangulateShape(profile.map(([x, y]) => new THREE.Vector2(x, y)), []);
    [[0, dirs[0].clone().negate(), rect], [rings.length - 1, dirs.at(-1).clone(), endRect ?? rect]].forEach(([e, want, r], j) => {
      if (!caps[j]) return;
      const pts = rings[e].map((q, k) => [...q.toArray(), ...inRect(r, 0.5 + 0.4 * Math.cos((k / m) * 6.283), 0.5 + 0.4 * Math.sin((k / m) * 6.283))]);
      for (const [A, B, Cc] of faces) tri(out, pts[A], pts[B], pts[Cc], want.toArray());
    });
  }
}
const hex = (r) => Array.from({ length: 6 }, (_, k) => [r * Math.cos((k * Math.PI) / 3), r * Math.sin((k * Math.PI) / 3)]);
const bar = (w, t) => [[-w / 2, -t / 2], [w / 2, -t / 2], [w / 2, t / 2], [-w / 2, t / 2]];

// ---------- The cushions: a padded slab borrowing the panel box's steps 1 and 2 (map part 5) ----------
// Local frame: x across (middle 0), y up from where the cushion sits on its shell (0), z from z0 to z1 (seat: back to front;
// back: foot to top), its crown's peak at zm. Step 1, the box; step 2, the edges round the top face and the upright corners round
// by r, the bottom edges sharp where it sits on its shell. A round gets a quarter of the class's side count (3 pieces), or one
// bevel under the chamfer size. `rf` is the front edge's own round {h, v}; draft 0.3's plain slabs give it the same round.
// The cap is a grid: `cols` and `rows` are its inside lines, and `disp(x, z)` lifts it (no lift on a plain slab). The rings carry
// the same `cols` on their front and back runs, so the cap meets them with no crack. A plain slab has none. Returns the cushion
// and its shell, local, and where the front's middle falls on the side band (for the front check, map part 3).
function slab({ W, z0, z1, zm, H, r, rf, steps, cols, rows, disp, rects }) {
  const cx = W / 2 - r;
  const ringAt = (iS, iF, yS, yF) => {
    const xL = -W / 2 + iS, xR = W / 2 - iS, zB = z0 + iS, zF = z1 - iF, rc = Math.max(0, r - iS), pts = [];
    const arc = (ccx, ccz, from, yA, yB, sqx, sqz) => { for (let k = 0; k <= steps; k++) { const f = k / steps, ph = from + (f * Math.PI) / 2; pts.push([ccx + rc * Math.cos(ph), yA + (yB - yA) * f, ccz + rc * Math.sin(ph), sqx, sqz]); } };
    pts.push([xR, yS, zm, xR, zm]);
    arc(xR - rc, zF - rc, 0, yS, yF, xR, zF);
    for (const x of [...cols].reverse()) pts.push([x, yF, zF, x, zF]);
    arc(xL + rc, zF - rc, Math.PI / 2, yF, yS, xL, zF);
    pts.push([xL, yS, zm, xL, zm]);
    arc(xL + rc, zB + rc, Math.PI, yS, yS, xL, zB);
    for (const x of cols) pts.push([x, yS, zB, x, zB]);
    arc(xR - rc, zB + rc, 1.5 * Math.PI, yS, yS, xR, zB);
    return pts;
  };
  const rings = [ringAt(0, 0, 0, 0), ringAt(0, 0, H - r, H - rf.v)];
  for (let k = 1; k <= steps; k++) { const a = ((k / steps) * Math.PI) / 2; rings.push(ringAt(r * (1 - Math.cos(a)), rf.h * (1 - Math.cos(a)), H - r + r * Math.sin(a), H - rf.v + rf.v * Math.sin(a))); }
  const N = rings[0].length, zc = (z0 + z1) / 2;
  // UV: the side band by its length round, the rest seen from above. the builder notes (draft 0.4's Shared spots): a corner point takes its square corner's UV, so
  // a step that adds or drops corner pieces covers the same texels.
  const per = [0];
  for (let i = 1; i <= N; i++) per.push(per[i - 1] + Math.hypot(rings[0][i % N][0] - rings[0][i - 1][0], rings[0][i % N][2] - rings[0][i - 1][2]));
  const top = (sqx, sqz) => inRect(rects.top, (sqx + W / 2) / W, (sqz - z0) / (z1 - z0));
  const cushion = [], shell = [];
  for (let j = 0; j < rings.length - 1; j++) for (let i = 0; i < N; i++) {
    const A = rings[j][i], B = rings[j][(i + 1) % N], C = rings[j + 1][(i + 1) % N], D = rings[j + 1][i];
    const uvOf = (p, k) => (j === 0 ? inRect(rects.side, per[k] / per[N], p[1] / H) : top(p[3], p[4]));
    const want = sub([(A[0] + B[0] + C[0] + D[0]) / 4, (A[1] + B[1] + C[1] + D[1]) / 4, (A[2] + B[2] + C[2] + D[2]) / 4], [0, H * 0.3, zc]);
    quad(cushion, [...A.slice(0, 3), ...uvOf(A, i)], [...B.slice(0, 3), ...uvOf(B, i + 1)], [...C.slice(0, 3), ...uvOf(C, i + 1)], [...D.slice(0, 3), ...uvOf(D, i)], want);
  }
  const X = [-cx, ...cols, cx], Z = [z0 + r, ...rows, z1 - rf.h];
  const g = (x, z) => [x, H + disp(x, z - zm, cx, zm - (z0 + r), z1 - rf.h - zm, z), z, ...top(x, z)];   // the lift is about the crown's peak
  for (let a = 0; a < X.length - 1; a++) for (let b = 0; b < Z.length - 1; b++) quad(cushion, g(X[a], Z[b]), g(X[a + 1], Z[b]), g(X[a + 1], Z[b + 1]), g(X[a], Z[b + 1]), [0, 1, 0]);
  // The shell: the cushion's foot ring run down by its thickness, and its underside. Its top is under the cushion, unseen.
  for (let i = 0; i < N; i++) {
    const A = rings[0][i], B = rings[0][(i + 1) % N], s = (p, y, k) => [p[0], y, p[2], ...inRect(rects.shellSide, per[k] / per[N], (y + SHELL) / SHELL)];
    quad(shell, s(A, -SHELL, i), s(B, -SHELL, i + 1), s(B, 0, i + 1), s(A, 0, i), sub([(A[0] + B[0]) / 2, -SHELL / 2, (A[2] + B[2]) / 2], [0, -SHELL / 2, zc]));
  }
  const foot = rings[0].filter((p, i, l) => Math.hypot(p[0] - l.at(i - 1)[0], p[2] - l.at(i - 1)[2]) > 1e-6);
  const shape = foot.map((p) => new THREE.Vector2(p[0], p[2]));
  for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(shape, [])) {
    const P = (p) => [p[0], -SHELL, p[2], ...inRect(rects.shellBottom, (p[3] + W / 2) / W, (p[4] - z0) / (z1 - z0))];
    tri(shell, P(foot[a]), P(foot[b]), P(foot[c]), [0, -1, 0]);
  }
  // The front's middle on the shell's side band, for the front check (map part 3): halfway along the front's straight run, which
  // runs from the end of the front right corner to the start of the front left one
  const f0 = steps + 1, f1 = f0 + 1 + cols.length;
  return { cushion, shell, frontU: (per[f0] + per[f1]) / 2 / per[N] };
}

// ---------- The model ----------

function buildModel(spec, { variant, state, damage = null, sizes: given = {}, picks: chosen = {}, switches: flipped = {}, tints: tinted = {}, step = 0, skip = [], keep = null }) {
  const facts = spec.facts;
  const detail = damage ? {} : detailAt(ladder, step, skip);
  const v = resolve(facts, variant, given, { picks: chosen, switches: flipped });
  state ??= v.states[0];
  const s = v.sizes, p = plan(s), o = { ...options, ...v.picks };
  const cls = spec.classes[variant]?.class ?? "medium", table = spec.shared.classTable[cls];
  const named = [];
  const has = (n) => v.loose.includes(n) || v.fixed.includes(n);
  const own = facts.variants?.[variant] || {};
  // The mesh back is told by its layout line and recipe choice, not its name
  const meshBack = /see-through/.test(String(own.layout?.back ?? facts.shape.layout.back));
  const sides = detail.sides === "top" ? table.sides.at(-1) : table.sides[0];   // the wheels are a must-have: main round parts (shared lists)
  const roundSteps = (r) => (r < 10 ? 1 : detail.roundSteps ?? Math.round(table.sides[0] / 4));   // panel box step 2 and its chamfer default
  const knobSides = detail.knobSides ?? 8;   // guess 14: a 65 mm knob is between a thin rod (6) and a main round part (12)
  const pieces = [];   // { name, tris, upper, kind }
  const put = (name, tris, upper = false, kind = "solid") => { pieces.push({ name, tris, upper, kind }); return tris; };
  const paths = [];    // outline points (map part 6): [id, mesh, path, upper, closed]
  const markers = [];  // [name, at, on, upper]
  const X3 = [1, 0, 0], Y3 = [0, 1, 0];

  // --- The base: five legs 72 degrees apart, one straight back; each a channel (drawn as a square tube, tube frame recipe), the
  // same on every base pick (draft 0.3), swept from the hub's top out and down, then level over its socket for its last 1.2 tip
  // widths, narrowing to 0.8 of the leg width at the tip. The hub, a round boss. ---
  const metal = !/plastic/.test(o.base);
  const legProfile = [[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5]].map(([a, b]) => [a * p.w, b * p.w]);
  const yh = p.hubTop - p.w / 2, yt = p.cTop + 0.4 * p.w;   // the leg's top level with the hub's top; its tip's underside on the caster
  // The spec (draft 0.4): the level run, 1.2 tip widths, is counted from where the bend ends, so the corner sits that far plus the bend's reach in
  const r0 = 0.5 * p.hubR, level = 1.2 * 0.8 * p.w;
  let rk = p.Rtip - level;
  for (let it = 0; it < 4; it++) { const turn = Math.atan2(yh - yt, rk - r0); rk = p.Rtip - level - 2 * p.w * Math.tan(turn / 2); }
  const sockets = [];
  for (let k = 0; k < 5; k++) {
    const th = Math.PI + (k * 2 * Math.PI) / 5, d = [Math.sin(th), 0, Math.cos(th)], at = (r, y) => [d[0] * r, y, d[2] * r];
    const raw = [at(r0, yh), at(rk, yt), at(p.Rtip, yt)];
    const path = rounded(raw, 2 * p.w, detail.bends === "more" ? "more" : undefined);   // the recipe: bends round twice the thickness
    const scales = path.map((q) => 1 - 0.2 * THREE.MathUtils.clamp((Math.hypot(q[0], q[2]) - r0) / (rk - r0), 0, 1));
    const side = cross(Y3, sub(path[1], path[0])), ls = Math.hypot(...side);
    sweepSoup(put(`leg ${k + 1}`, []), path, legProfile, side.map((x) => x / ls), T.legs, { scales, caps: [false, true] });
    paths.push([`leg ${k + 1}`, `leg ${k + 1}`, raw, false]);
    sockets.push(at(p.Rtip - 0.4 * p.w, 0));   // the spec (draft 0.3): the socket half a tip's width in from the end
  }
  // Caps are laid flat (polar), so a step that adds sides keeps inside the texels the model as built uses (step guess)
  const capShrink = (n0, n1) => (n1 > n0 ? Math.cos(Math.PI / n0) : 1);
  const hubTris = put("hub", []);
  spinSoup(hubTris, [[p.hubR, p.hubBot], [p.hubR, p.hubTop]], sides, [0, 0, 0], "y", { rect: T.hub });
  spinSoup(hubTris, [[0, p.hubBot], [p.hubR, p.hubBot]], sides, [0, 0, 0], "y", { polar: HUBCAP[0], shrink: capShrink(table.sides[0], sides) });
  spinSoup(hubTris, [[p.hubR, p.hubTop], [0, p.hubTop]], sides, [0, 0, 0], "y", { polar: HUBCAP[1], shrink: capShrink(table.sides[0], sides) });

  // --- Casters: the shared twin-wheel caster at its default 50 mm. Two wheels side by side under a rounded hood, on a stem in the
  // leg's socket; the hood's top 1.2 diameters up. Swiveling, so each trails a quarter of its diameter behind its stem, toward the
  // back, as if last pushed toward the front (the spec). The spec (draft 0.3): each wheel a quarter of its diameter wide, the two
  // touching, so their inner faces are hidden and left out; the hood a half round over both, open below. Draft 0.4: the hood 2 mm
  // clear of the wheels at each side and above, and an 11 mm stem hidden in the leg's socket. ---
  const R = p.Dc / 2, ww = p.Dc / 4, trail = p.Dc / 4, Rh = HOOD_R;
  const shrink = sides > table.sides[0] ? Math.cos(Math.PI / table.sides[0]) : 1;   // step guess: more sides keep inside the face print
  sockets.forEach(([xs, , zs], k) => {
    const c = [xs, R, zs - trail], tris = put(`caster wheels ${k + 1}`, []);
    spinSoup(tris, [[0, -ww], [R, -ww], [R, 0]], sides, c, "x", { polar: WHEEL, shrink });
    spinSoup(tris, [[R, 0], [R, ww], [0, ww]], sides, c, "x", { polar: WHEEL, shrink });
    const hood = put(`caster hood ${k + 1}`, []), hw = ww + 2, segs = 4;
    for (let i = 0; i < segs; i++) {
      const a0 = (i / segs) * Math.PI, a1 = ((i + 1) / segs) * Math.PI, P = (x, a) => [x, c[1] + Rh * Math.sin(a), c[2] + Rh * Math.cos(a)];
      const uv = (a, b) => inRect(T.hood, a, b);
      quad(hood, [...P(xs - hw, a0), ...uv(0, i / segs)], [...P(xs + hw, a0), ...uv(1, i / segs)], [...P(xs + hw, a1), ...uv(1, (i + 1) / segs)], [...P(xs - hw, a1), ...uv(0, (i + 1) / segs)], [0, Math.sin((a0 + a1) / 2), Math.cos((a0 + a1) / 2)]);
      for (const sx of [-1, 1]) tri(hood, [xs + sx * hw, c[1], c[2], ...inRect(T.hood, 0.5, 0)], [...P(xs + sx * hw, a0), ...inRect(T.hood, 0.5 + 0.5 * Math.cos(a0), Math.sin(a0))], [...P(xs + sx * hw, a1), ...inRect(T.hood, 0.5 + 0.5 * Math.cos(a1), Math.sin(a1))], [sx, 0, 0]);
    }
    // The stem, a thin rod (6 sides), 11 mm across (draft 0.4) at its corners. It stands a trail ahead of the hood's top, where the
    // hood has dropped about 3 mm, so a sliver shows between the hood and the leg; the rest is inside them.
    spinSoup(hood, [[5.5, p.cTop - 10], [5.5, p.cTop + 10]], 6, [xs, 0, zs], "y", { rect: T.stem });
  });

  // --- The column and its cover. The column runs from the hub's bottom, through the hub, to the mechanism (draft 0.3); raised, it
  // slides up by the lift, its bare tube showing above the cover, and keeps at least 30 mm inside the cover and hub. ---
  const raised = /raised/.test(state), tilted = /tilt/.test(state);
  const colTopNow = p.colTop + (raised ? s.lift : 0), colR = s.column / 2, coverR = (1.4 * s.column) / 2;
  spinSoup(put("column", []), [[colR, p.hubBot + (raised ? s.lift : 0)], [colR, colTopNow]], sides, [0, 0, 0], "y", { rect: T.column });
  spinSoup(put("column cover", []), [[coverR, p.hubTop], [coverR, p.colTop], [colR, p.colTop]], sides, [0, 0, 0], "y", { rect: T.cover });
  paths.push(["column", "column", [[0, p.hubTop, 0], [0, colTopNow, 0]], false]);

  // --- Under the seat: the mechanism, the lift lever and the tilt knob ---
  boxSoup(put("mechanism", [], true), [-0.225 * p.W, 0.225 * p.W], [p.colTop, p.colTop + MECH], [-p.D / 4, p.D / 4], T.steel, ["top"]);
  // The spec (draft 0.3): the lever on the sitter's right, -X; a flat bar paddle (as wide as the tube, the bar thickness thick),
  // level, from the mechanism's side out to just past the seat's edge, at the mechanism's middle height, an eighth of the seat depth
  // forward of its middle.
  const lever = [[-(p.W / 2 + GAP), -0.225 * p.W], [p.colTop + MECH / 2 - p.barT / 2, p.colTop + MECH / 2 + p.barT / 2], [p.D / 8 - p.t / 2, p.D / 8 + p.t / 2]];
  // The spec (draft 0.3): the knob hangs under the mechanism's front, its axis upright, its front flush with the mechanism's (draft 0.4)
  const knobAt = [0, p.colTop - KNOB / 4, p.D / 4 - KNOB / 2];
  if (detail.small === false) {
    if (has("lift lever")) markers.push(["lift lever", [-(p.W / 2) * 0.45, p.colTop + MECH / 2, p.D / 8], "mechanism", true]);
    if (has("tilt knob")) markers.push(["tilt knob", knobAt, "mechanism", true]);
  } else {
    if (has("lift lever")) boxSoup(put("lift lever", [], true), ...lever, T.lever);
    if (has("tilt knob")) {
      const kt = put("tilt knob", [], true);
      spinSoup(kt, [[KNOB / 2, p.colTop - KNOB / 2], [KNOB / 2, p.colTop]], knobSides, [0, 0, knobAt[2]], "y", { rect: T.knob });
      spinSoup(kt, [[0, p.colTop - KNOB / 2], [KNOB / 2, p.colTop - KNOB / 2]], knobSides, [0, 0, knobAt[2]], "y", { polar: KNOBCAP, shrink: capShrink(8, knobSides) });
    }
  }

  // --- The seat: the cushion on its shell, flat on the mechanism, its middle over the column ---
  // Draft 0.3: a plain padded slab, by the seat round. No crown and no front rolled down until the padded slab recipe.
  const flat = () => 0;
  const seat = slab({ W: p.W, z0: -p.D / 2, z1: p.D / 2, zm: 0, H: p.H, r: p.seatR, rf: { h: p.seatR, v: p.seatR }, steps: roundSteps(p.seatR),
    cols: [], rows: [], disp: flat, rects: { top: T.seatTop, side: T.seatSide, shellSide: T.seatShellSide, shellBottom: T.seatShellBottom } });
  const seatY = (q) => [q[0], q[1] + p.shellTop, q[2], q[3], q[4]];
  put("seat cushion", seat.cushion.map((t) => t.map(seatY)), true);
  put("seat shell", seat.shell.map((t) => t.map(seatY)), true);
  const frontUV = inRect(T.seatShellSide, seat.frontU, 0.5);

  // --- The back, on the spine: its foot the back gap above the seat's top at its back edge, leaning back by the back lean.
  // Local (x across, n out toward the person from its back face, u up along it) to the chair: x is turned round so the back
  // stays a right-handed frame. ---
  const backParts = (O, BL) => {
    const at = (x, n, u) => [O[0] - x, O[1] + u * p.U[1] + n * p.N[1], O[2] + u * p.U[2] + n * p.N[2]];
    const out = [];
    if (!meshBack) {
      // Draft 0.3: a plain padded slab like the seat, by its own back round. No crown, curve or rolls until the padded slab recipe.
      const back = slab({ W: p.BW, z0: 0, z1: BL, zm: BL / 2, H: p.BH, r: p.backR, rf: { h: p.backR, v: p.backR }, steps: roundSteps(p.backR),
        cols: [], rows: [], disp: flat, rects: { top: T.backTop, side: T.backSide, shellSide: T.backShellSide, shellBottom: T.backShellBottom } });
      const place = (q) => [...at(q[0], q[1] + SHELL, q[2]), q[3], q[4]];
      out.push(["back cushion", back.cushion.map((t) => t.map(place))], ["back shell", back.shell.map((t) => t.map(place))]);
    } else {
      // The mesh back: a loop of tube, the mesh across it. The spec (draft 0.3): the back width and height are the loop's outside,
      // its corners bent round twice the tube. The recipe: the mesh in the tubes' middle plane, just inside them.
      const tr = p.t / 2, ex = p.BW / 2 - tr, loop = [[ex, tr], [ex, BL - tr], [-ex, BL - tr], [-ex, tr]].map(([x, u]) => at(x, tr, u));
      const frame = [];
      sweepSoup(frame, rounded(loop, 2 * p.t, detail.bends, true), hex(tr), X3, T.frame, { closed: true });   // corners out to the sides, so the width is outside them
      out.push(["back frame", frame]);
      const panel = [], gx = ex - tr / 2, P = (x, u) => [...at(x, tr, u), ...inRect(T.backTop, (x + p.BW / 2) / p.BW, u / BL)];
      quad(panel, P(-gx, 1.5 * tr), P(gx, 1.5 * tr), P(gx, BL - 1.5 * tr), P(-gx, BL - 1.5 * tr), p.N);   // its edges inside the tubes
      out.push(["back mesh", panel, "mesh"]);
      if (has("lumbar pad")) {   // across the mesh's back at a third of the back's height, as wide as the frame inside
        const lp = [], u0 = BL / 3 - LUMBAR.tall / 2;
        boxSoup(lp, [-(ex - tr), ex - tr], [tr - 2 - LUMBAR.thick, tr - 2], [u0, u0 + LUMBAR.tall], T.lumbar);
        out.push(["lumbar pad", lp.map((t) => t.map((q) => [...at(q[0], q[1], q[2]), q[3], q[4]]))]);
      }
      paths.push(["back frame", "back frame", loop, true, true]);
    }
    return out;
  };
  // The back's foot and length: its lowest point the back gap above the seat's edge, its top the back height above the seat.
  // Worked out by building it and correcting, since the lean decides which corner is lowest.
  let uf = p.uf, BL = (p.topY - p.footY) / p.cL;
  const pathsBefore = paths.length, Oat = (u) => add3(add3(p.C, p.N, p.barT / 2), p.U, u);
  for (let it = 0; it < 6; it++) {
    const ys = backParts(Oat(uf), BL).flatMap(([, tris]) => tris.flatMap((t) => t.map((q) => q[1])));
    paths.length = pathsBefore;
    const dMin = p.footY - Math.min(...ys), dMax = p.topY - Math.max(...ys);
    if (Math.abs(dMin) < 1e-5 && Math.abs(dMax) < 1e-5) break;
    uf += dMin / p.cL; BL += (dMax - dMin) / p.cL;
  }
  const back = { O: Oat(uf), parts: backParts(Oat(uf), BL) };
  const O = back.O;

  // --- The spine: a flat bar twice the tube wide, from the mechanism's back under the seat to just behind its back edge, bending up
  // behind the back to its middle. guess 20: it bends round twice its own thickness. ---
  const arms = has("arm") ? o.arms : "none", loop = /loop/.test(arms);
  // Bent kinks the spine just above the seat, unless loop arms hold the back: then it kinks the +X loop arm (the spec, draft 0.3)
  const spineBent = damage === "bent" && !loop, armBent = damage === "bent" && loop;
  // A turn of `deg` about the line through `at` along `axis`, for the damages
  const turnAbout = (at, axis, deg) => { const qn = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(...axis).normalize(), rad(deg)); return (q) => [...new THREE.Vector3(...sub(q, at)).applyQuaternion(qn).toArray().map((x, k) => x + at[k]), ...q.slice(3)]; };
  const spineEnd = add3(p.C, p.U, uf + BL / 2), uk = (p.yE + GAP - p.C[1]) / p.cL, kink = add3(p.C, p.U, uk);   // bent and snapped: just above the seat
  const spineRaw = [[0, p.ySp, -p.D / 4], p.C, ...(spineBent ? [kink] : []), damage === "snapped" ? add3(p.C, p.U, uk + 30) : spineEnd];
  sweepSoup(put("spine", [], true), rounded(spineRaw, 2 * p.barT, detail.bends), bar(2 * p.t, p.barT), X3, T.steel, damage === "snapped" ? { endRect: T.broken } : {});
  paths.push(["spine", "spine", [[0, p.ySp, -p.D / 4], p.C, spineEnd], true]);
  if (damage !== "snapped") for (const [name, tris, kind] of back.parts) put(name, tris, true, kind);


  // --- The arms, by the arms pick (the arms line, draft 0.3) ---
  const padBot = p.armTop - PAD.thick;
  for (const [hand, sx] of [["left", -1], ["right", 1]]) {
    if (/^t/.test(arms)) {
      // The spec (draft 0.3): each post bolted under the shell 60 mm in from its side, at the seat's middle front to back; the pad
      // centred over the post
      const raw = [[sx * (p.W / 2 - 60), p.ySp, 0], [sx * p.xa, p.ySp, 0], [sx * p.xa, padBot, 0]];
      sweepSoup(put(`arm bar ${hand}`, [], true), rounded(raw, 2 * p.barT, detail.bends), bar(p.t, p.barT), [0, 0, 1], T.armBar);
      boxSoup(put(`arm pad ${hand}`, [], true), [sx * p.xa - PAD.wide / 2, sx * p.xa + PAD.wide / 2], [padBot, p.armTop], [-PAD.len / 2, PAD.len / 2], T.armPad);
      paths.push([`arm ${hand}`, `arm bar ${hand}`, raw, true]);
    } else if (loop) {
      // The spec (draft 0.4): from under the seat 60 mm in from its side and a sixth of the seat depth back from its front, out and
      // up just outside the seat to the arm height, level back to just past the back's front, where it carries on as a tab, in until
      // it meets the back shell's side, then back 40 mm flat along the middle of that side, bolted there (on the mesh back, the
      // frame's side). Bent round the up bend, the bar lies on edge going back, so going back along the side it lies flat on it.
      // guess 28: "the back shell's side" is the back's whole side, cushion and shell (the shell's own side is only 12 mm across,
      // narrower than the 35 mm tab); the tab turns in at the level run's end until its inner face is on the side's flat plane, and
      // the 40 mm run back is level, like the run before it. The tab is a bracket (tube frame step 3), its two turns pressed sharp:
      // it steps straight in, then runs back. On the executive, whose back is as wide as the seat, the step in is only 5 mm, shorter
      // than the bar is thick, so a square step would fold the bar onto itself: there it joggles in at 45 degrees instead. Curved
      // bends would cost 64 triangles more and can't fit a 5 mm step.
      const zl = p.D / 2 - p.D / 6, yl = padBot - p.t / 2;
      const zAt = (n) => { const u = (yl - O[1] - n * p.sL) / p.cL; return O[2] - u * p.sL + n * p.cL; };
      const nFront = meshBack ? p.t : SHELL + p.BH;
      const zEnd = zAt(nFront) - GAP, xTab = sx * (p.BW / 2 + p.barT / 2), step = p.xa - Math.abs(xTab);
      let main = [[sx * (p.W / 2 - 60), p.ySp, zl], [sx * p.xa, p.ySp, zl], [sx * p.xa, yl, zl], [sx * p.xa, yl, zEnd]];
      const jog = step < p.barT ? step : 0;
      let tab = damage === "snapped" ? [] : [[xTab, yl, zEnd - jog], [xTab, yl, zEnd - jog - 40]];
      let padTurn = (q) => q;
      if (armBent && sx > 0) {
        // Bent (the spec, draft 0.4): the +X loop arm kinks halfway up its front upright, outward toward +X, so its back end swings
        // out and down clear of the seat, its tab torn off the back shell; the back stays. 30 degrees, the shared bend.
        const at = [sx * p.xa, (p.ySp + yl) / 2, zl];
        padTurn = turnAbout(at, [0, 0, -1], 30);   // up turns toward +X
        main = [main[0], main[1], at, ...main.slice(2).map((q) => padTurn(q))];
        tab = tab.map((q) => padTurn(q));
      }
      const raw = [...main, ...tab];
      // Each broken end takes the broken-edge spot (the spec, draft 0.4; builder notes): a bent arm's torn tab, and a snapped
      // chair's arm ends, where the tabs tore out with the back
      const torn = damage === "snapped" || (armBent && sx > 0);
      sweepSoup(put(`arm bar ${hand}`, [], true), [...rounded(main, 2 * p.barT, detail.bends), ...tab], bar(p.t, p.barT), [0, 0, 1], T.armBar, torn ? { endRect: T.broken } : {});
      // The spec (draft 0.3): the level run padded the t-arm pad's width and thickness, along the whole run
      const pad = put(`arm pad ${hand}`, [], true);
      boxSoup(pad, [sx * p.xa - PAD.wide / 2, sx * p.xa + PAD.wide / 2], [padBot, p.armTop], [zEnd, zl], T.armPad);
      pieces.at(-1).tris = pad.map((t) => t.map(padTurn));
      paths.push([`arm ${hand}`, `arm bar ${hand}`, raw, true]);
    }
  }

  // --- Damage: bent kinks the spine just above the seat, 30 degrees (shared lists), toward halfway between +X and the back, so the
  // back hangs askew (the spec, draft 0.4). Snapped breaks the back off at the spine, leaving a 30 mm stub of flat bar above the
  // kink (draft 0.4), its end on the broken-edge spot; loop arms lose their tabs with it. ---
  if (spineBent) {
    const toward = [1, 0, -1], turn = turnAbout(kink, cross(p.U, toward), 30);
    const beyond = (q) => (q[1] - kink[1]) * p.U[1] + (q[2] - kink[2]) * p.U[2] > 1e-6;
    for (const pc of pieces) {
      if (/^back|lumbar/.test(pc.name)) pc.tris = pc.tris.map((t) => t.map(turn));
      else if (pc.name === "spine") pc.tris = pc.tris.map((t) => t.map((q) => (beyond(q) ? turn(q) : q)));
    }
  }

  // --- States: raised lifts everything above the column by the lift; tilted back turns it back by the tilt about a line across the
  // top of the column. The spec (draft 0.3): the mechanism, lever and knob turn with the seat. ---
  const tl = tilted ? rad(s.tilt) : 0, lift = raised ? s.lift : 0;
  const xf = (q) => {
    let y = q[1] + lift, z = q[2];
    if (tl) { const dy = y - p.colTop, dz = z; y = p.colTop + dy * Math.cos(tl) + dz * Math.sin(tl); z = -dy * Math.sin(tl) + dz * Math.cos(tl); }
    return [q[0], y, z, ...q.slice(3)];
  };
  for (const pc of pieces) if (pc.upper) pc.tris = pc.tris.map((t) => t.map(xf));

  // --- The pivot: the middle of what touches the ground (map part 3: a chair that overhangs its feet), the wheels' bottoms ---
  const contact = pieces.filter((pc) => /^caster wheels/.test(pc.name)).flatMap((pc) => pc.tris.flat()).filter((q) => q[1] < 0.5);
  const mid = (k) => (Math.min(...contact.map((q) => q[k])) + Math.max(...contact.map((q) => q[k]))) / 2;
  const shift = [-mid(0), 0, -mid(2)], sh = (q) => [q[0] + shift[0], q[1], q[2] + shift[2]];

  // --- Texture and materials ---
  const texSize = table.texture;
  const tint = tintsOf(facts, variant, chosen, tinted);
  const { texture, canvas } = canvasTexture(texSize, (ctx, n) => paint(ctx, n, { tint, o, meshBack, s }));
  const vinyl = /vinyl/.test(o.upholstery);   // the spec (draft 0.3): the base picks change only the surface. guess 23: one material, so the upholstery pick changes only the print and shine
  const solid = new THREE.MeshStandardMaterial({ map: texture, metalness: metal ? 0.25 : 0.05, roughness: vinyl ? 0.5 : 0.75, name: [].concat(v.material).join(", ") });
  const see = new THREE.MeshStandardMaterial({ map: texture, metalness: 0, roughness: 0.8, alphaTest: 0.5, side: THREE.DoubleSide, name: "see-through mesh" });
  const group = new THREE.Group();
  group.name = "office chair";
  // `keep` (a probe's own extra, for close-up shots only): build only the parts whose names match
  const keepRe = keep ? new RegExp(keep) : null;
  for (const pc of pieces) if (pc.tris.length && (!keepRe || keepRe.test(pc.name))) group.add(meshOf(pc.name, pc.tris.map((t) => t.map((q) => [...sh(q), q[3], q[4]])), pc.kind === "mesh" ? see : solid));
  for (const [name, at, on, upper] of markers) group.add(marker(name, sh(upper ? xf(at) : at).map((x) => x / 1000), on));
  // The gas lift (the spec, draft 0.3): the column slides up in its cover and hub by the lift and keeps at least 30 mm inside them
  group.userData.pivot = "ground";   // map part 3: a chair that overhangs its feet pivots on the middle of its wheels
  group.userData.slides = [{ name: "gas lift", stroke: s.lift, tube: p.colLen, keep: KEEP }];
  if (!damage) group.userData.points = paths.flatMap(([id, mesh, path, upper, closed]) => pathPoints(id, mesh, path.map((q) => sh(upper ? xf(q) : q).map((x) => x / 1000)), { closed: !!closed }));
  return { group, canvas, texSize, named, material: [].concat(v.material).join(", "), sizes: s, state, frontUV, frontMesh: "seat shell", plan: p, tints: tint, arms };
}

// Soup to a mesh, mm to metres. Normals are smoothed between faces that meet at under 62 degrees.
function meshOf(name, tris, material) {
  const key = (q) => `${Math.round(q[0] * 100)},${Math.round(q[1] * 100)},${Math.round(q[2] * 100)}`;
  const faces = tris.map((t) => { const n = normalOf(t), l = Math.hypot(...n) || 1; return { n, u: n.map((x) => x / l) }; });
  const at = new Map();
  tris.forEach((t, i) => t.forEach((q) => { const k = key(q); if (!at.has(k)) at.set(k, []); at.get(k).push(i); }));
  const pos = [], nor = [], uv = [];
  tris.forEach((t, i) => t.forEach((q) => {
    const sum = [0, 0, 0];
    for (const j of at.get(key(q))) if (dot(faces[i].u, faces[j].u) > 0.47) faces[j].n.forEach((x, k) => (sum[k] += x));
    const l = Math.hypot(...sum) || 1;
    pos.push(q[0] / 1000, q[1] / 1000, q[2] / 1000); uv.push(q[3], q[4]); nor.push(...sum.map((x) => x / l));
  }));
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex([...Array(pos.length / 3).keys()]);
  return Object.assign(new THREE.Mesh(g, material), { name });
}

// ---------- Texture (guess 17, 18) ----------
const shade = (hex, f) => "#" + [1, 3, 5].map((i) => Math.min(255, Math.round(parseInt(hex.slice(i, i + 2), 16) * f)).toString(16).padStart(2, "0")).join("");
function paint(ctx, n, { tint, o, meshBack }) {
  const R = (rect, color, pad = 0.004) => { ctx.fillStyle = color; ctx.fillRect((rect[0] - pad) * n, (rect[1] - pad) * n, (rect[2] - rect[0] + 2 * pad) * n, (rect[3] - rect[1] + 2 * pad) * n); };
  const up = tint.upholstery, plastic = tint.plastic, vinyl = /vinyl/.test(o.upholstery);
  const base = /aluminum/.test(o.base) ? "#b9bdc1" : /chrome/.test(o.base) ? "#d9dde2" : plastic;
  const top = (rect) => {   // the upholstery: a welt round the edge, seams and weave in the normal map, drawn here as tone
    R(rect, up);
    ctx.strokeStyle = shade(up, 0.6); ctx.lineWidth = 3; ctx.strokeRect(rect[0] * n + 6, rect[1] * n + 6, (rect[2] - rect[0]) * n - 12, (rect[3] - rect[1]) * n - 12);
    if (vinyl) { const g = ctx.createLinearGradient(rect[0] * n, rect[1] * n, rect[2] * n, rect[3] * n); g.addColorStop(0.3, "rgba(255,255,255,0)"); g.addColorStop(0.5, "rgba(255,255,255,0.12)"); g.addColorStop(0.7, "rgba(255,255,255,0)"); ctx.fillStyle = g; ctx.fillRect(rect[0] * n, rect[1] * n, (rect[2] - rect[0]) * n, (rect[3] - rect[1]) * n); }
    else { ctx.fillStyle = shade(up, 1.12); for (let y = rect[1] * n; y < rect[3] * n; y += 4) for (let x = rect[0] * n + ((y / 4) % 2) * 2; x < rect[2] * n; x += 4) ctx.fillRect(x, y, 1, 1); }
  };
  top(T.seatTop); R(T.seatSide, shade(up, 0.85));
  if (meshBack) {   // the mesh: a fine weave with gaps, in the upholstery color
    const [u0, v0, u1, v1] = T.backTop;
    ctx.clearRect(u0 * n - 4, v0 * n - 4, (u1 - u0) * n + 8, (v1 - v0) * n + 8);
    ctx.fillStyle = up;
    for (let x = u0 * n; x <= u1 * n; x += 4) ctx.fillRect(x, v0 * n, 2, (v1 - v0) * n);
    for (let y = v0 * n; y <= v1 * n; y += 4) ctx.fillRect(u0 * n, y, (u1 - u0) * n, 2);
  } else {
    top(T.backTop);
  }
  R(T.backSide, shade(up, 0.85));
  for (const k of ["seatShellSide", "backShellSide", "seatShellBottom", "backShellBottom", "cover", "armBar", "knob", "lever", "hood", "lumbar", "frame"]) R(T[k], plastic);
  R(T.armPad, shade(plastic, 0.8)); R(T.legs, base); R(T.hub, base);
  for (const [cu, cv, cr] of [...HUBCAP, KNOBCAP]) { ctx.fillStyle = cu > 0.85 ? plastic : base; ctx.beginPath(); ctx.arc(cu * n, cv * n, cr * n * 1.15, 0, 7); ctx.fill(); }
  R(T.column, "#a7abb0"); R(T.steel, "#4b4d52"); R(T.stem, "#8a8d92"); R(T.tread, "#2a2b2e"); R(T.broken, "#6b625a");
  ctx.fillStyle = shade(plastic, 0.9); ctx.beginPath(); ctx.arc(WHEEL[0] * n, WHEEL[1] * n, WHEEL[2] * n * 1.1, 0, 7); ctx.fill();
  ctx.fillStyle = "#8a8d92"; ctx.beginPath(); ctx.arc(WHEEL[0] * n, WHEEL[1] * n, WHEEL[2] * n * 0.2, 0, 7); ctx.fill();
}

// ---------- Measuring ----------
// Sizes read back from the mesh. Everything above the column is turned back by the tilt it measures, and lowered by the lift it
// measures, before the seat and back are read.
export function measure(model) {
  const { group, state, arms } = model;
  group.updateMatrixWorld(true);
  const pts = (re) => { const out = []; group.traverse((m) => { if (!m.isMesh || !re.test(m.name)) return; const P = m.geometry.attributes.position; for (let i = 0; i < P.count; i++) out.push([P.getX(i) * 1000, P.getY(i) * 1000, P.getZ(i) * 1000]); }); return out; };
  const lo = (l, k) => Math.min(...l.map((q) => q[k])), hi = (l, k) => Math.max(...l.map((q) => q[k])), span = (l, k) => hi(l, k) - lo(l, k);
  const out = {};
  const col = pts(/^column$/), ax = (lo(col, 0) + hi(col, 0)) / 2, az = (lo(col, 2) + hi(col, 2)) / 2;
  // The base
  let reach = 0;
  for (let k = 1; k <= 5; k++) {
    const leg = pts(new RegExp(`^leg ${k}$`)), d = leg.reduce((a, q) => [a[0] + q[0] - ax, a[1] + q[2] - az], [0, 0]), l = Math.hypot(...d);
    reach = Math.max(reach, ...leg.map((q) => ((q[0] - ax) * d[0] + (q[2] - az) * d[1]) / l));
  }
  out["base diameter"] = { value: 2 * reach, part: "twice the legs' reach from the column, along each leg" };
  const legs = pts(/^leg \d$/), hub = pts(/^hub$/);
  out["hub height"] = { value: hi(hub, 1) - lo(legs, 1), part: "the tips' undersides to the hub's top" };
  const hubR = span(hub, 0) / 2, back1 = pts(/^leg 1$/).filter((q) => az - q[2] < 0.75 * hubR);
  out["leg width"] = { value: span(back1, 0), part: "the back leg's channel where it leaves the hub" };
  out.column = { corners: span(col, 0), flats: span(col, 0) * Math.cos(Math.PI / ((pts(/^column$/).length / 6) || 12)) };
  // The upper part, turned back and lowered
  const colTop = hi(col, 1), cover = pts(/^column cover$/), lift = colTop - hi(cover, 1);
  const shellAll = pts(/^seat shell$/);
  let nsum = [0, 0, 0];
  group.traverse((m) => {
    if (m.name !== "seat shell") return;
    const P = m.geometry.attributes.position;
    for (let i = 0; i < P.count; i += 3) {
      const t = [0, 1, 2].map((k) => [P.getX(i + k), P.getY(i + k), P.getZ(i + k)]), nn = normalOf(t), l = Math.hypot(...nn);
      if (l && nn[1] / l < -0.7) nsum = nsum.map((x, k) => x + nn[k]);
    }
  });
  const tilt = Math.atan2(nsum[2], -nsum[1]);
  const untilt = (q) => { const dy = q[1] - colTop, dz = q[2] - az; return [q[0], colTop + dy * Math.cos(tilt) - dz * Math.sin(tilt) - (state && /raised/.test(state) ? lift : 0), az + dy * Math.sin(tilt) + dz * Math.cos(tilt)]; };
  const U = (re) => pts(re).map(untilt);
  if (/raised/.test(state)) out.lift = { value: lift, part: "the column's bare tube above its cover" };
  if (/tilt/.test(state)) out.tilt = { value: (tilt * 180) / Math.PI, part: "degrees, the seat shell's underside" };
  const shell = shellAll.map(untilt), seat = U(/^seat cushion$/);
  out["seat width"] = { value: span(shell, 0), part: "the seat shell" };
  out["seat depth"] = { value: span(shell, 2), part: "the seat shell" };
  const seatTop = hi(seat, 1);
  out["seat height"] = { value: seatTop, part: "floor to the top of the seat's middle, lowered" };
  out["seat thickness"] = { value: seatTop - lo(shell, 1), part: "the shell's underside to the cushion's top" };
  const seatFlat = seat.filter((q) => q[1] > seatTop - 0.05);
  out["seat round"] = { value: (span(shell, 0) - span(seatFlat, 0)) / 2, part: "the seat shell's width less its cushion's flat top, halved" };
  const D = span(shell, 2), yE = hi(seat.filter((q) => q[2] < az - D / 4), 1);
  const backShell = U(/^back shell$/), backCushion = U(/^back cushion$/), frame = U(/^back frame$/), mesh = U(/^back mesh$/);
  const backAll = [...backShell, ...backCushion, ...frame];
  if (backAll.length) {
    out["back height"] = { value: hi(backAll, 1) - seatTop, part: "the seat's top to the back's top" };
    out["back width"] = { value: span(backShell.length ? backShell : frame, 0), part: backShell.length ? "the back shell" : "the frame, outside" };
    out["back gap"] = { value: lo(backAll, 1) - yE, part: "the seat's top at its back edge to the back's lowest point" };
    let bot, topP;
    if (backShell.length) {   // the shell's back face: its lowest point is its bottom edge, its farthest back its top edge
      bot = backShell.reduce((a, q) => (q[1] < a[1] ? q : a)); topP = backShell.reduce((a, q) => (q[2] < a[2] ? q : a));
    } else {   // the mesh's middle line
      const yMid = (lo(mesh, 1) + hi(mesh, 1)) / 2, low = mesh.filter((q) => q[1] < yMid), high = mesh.filter((q) => q[1] >= yMid);
      const avg = (l) => l.reduce((a, q) => a.map((x, k) => x + q[k] / l.length), [0, 0, 0]);
      bot = avg(low); topP = avg(high);
    }
    const lean = Math.atan2(bot[2] - topP[2], topP[1] - bot[1]);
    out["back lean"] = { value: (lean * 180) / Math.PI, part: "degrees back from upright" };
    if (backCushion.length) {
      const Nv = [0, Math.sin(lean), Math.cos(lean)];
      const nOf = (q) => dot(sub(q, bot), Nv), nMax = Math.max(...backCushion.map(nOf));
      out["back thickness"] = { value: nMax, part: "the shell's back face to the cushion's front" };
      out["back round"] = { value: (span(backShell, 0) - span(backCushion.filter((q) => nOf(q) > nMax - 0.05), 0)) / 2, part: "the back shell's width less its cushion's flat front, halved" };
    }
  }
  const pad = U(/^arm pad/);
  if (pad.length) out["arm height"] = { value: hi(pad, 1) - seatTop, part: `${arms}: the seat's top to the pads' top` };
  const spine = U(/^spine$/);
  out.tube = { value: span(spine, 0) / 2, part: "half the spine's width" };
  const spineFront = spine.filter((q) => q[2] > hi(spine, 2) - 0.05);
  out["bar thickness"] = { value: span(spineFront, 1), part: "the spine's front end, under the seat" };
  out["triangles by part"] = { value: 0, part: (() => { const c = {}; group.traverse((m) => { if (m.isMesh) { const k = m.name.replace(/ \d+$| (left|right)$/, ""); c[k] = (c[k] || 0) + m.geometry.index.count / 3; } }); return Object.entries(c).map(([k, x]) => `${k} ${x}`).join(", "); })() };
  return out;
}

// ---------- Range corners: what can't fit, worked out from the sizes alone ----------
export function fits(spec, given) {
  const { sizes: s } = resolve(spec.facts, null, given), p = plan(s), out = [], f1 = (x) => x.toFixed(1);
  if (p.colLen <= 0) out.push(`no room for the column: the seat height leaves ${f1(p.colLen)} mm between the hub and the mechanism`);
  if (s.lift + KEEP > p.colLen) out.push(`the lift (${f1(s.lift)}) and the ${KEEP} mm kept inside pass the column's length inside the cover and hub (${f1(p.colLen)})`);
  if (s["seat round"] > p.H) out.push(`the seat round (${f1(s["seat round"])}) is taller than the seat cushion's side (${f1(p.H)})`);
  if (s["back round"] > p.BH) out.push(`the back round (${f1(s["back round"])}) is taller than the back cushion's side (${f1(p.BH)})`);
  if (p.BW > p.W + 1e-6) out.push(`the back (${f1(p.BW)}) is wider than the seat (${f1(p.W)})`);
  // The back's foot over the seat: its front bottom edge, round by round, against the seat's flat top under it
  const seatAt = (z) => {
    const zb = -p.D / 2;
    if (z < zb) return -Infinity;
    if (z < zb + p.seatR) return p.yE - p.seatR + Math.sqrt(Math.max(0, p.seatR ** 2 - (zb + p.seatR - z) ** 2));
    return p.yE;
  };
  let worst = Infinity;
  for (const a of [0, 15, 30, 45, 60, 75, 90].map(rad)) {
    const n = SHELL + p.BH - p.backR + p.backR * Math.sin(a), u = p.backR * (1 - Math.cos(a));
    const y = p.O[1] + u * p.cL + n * p.sL, z = p.O[2] - u * p.sL + n * p.cL;
    worst = Math.min(worst, y - seatAt(z));
  }
  if (worst < 0) out.push(`the back cushion's foot sinks ${f1(-worst)} mm into the seat`);
  // The default t-arms: a pad against the back's sides
  const xIn = p.xa - PAD.wide / 2;
  if (xIn < p.BW / 2) {
    const n = SHELL + p.BH, y = p.armTop - PAD.thick, u = (y - p.O[1] - n * p.sL) / p.cL, z = p.O[2] - u * p.sL + n * p.cL;
    if (z > -PAD.len / 2) out.push(`a t-arm's pad runs ${f1(z + PAD.len / 2)} mm into the back's side`);
  }
  return out;
}

// ---------- Named parts (builder notes): the layout's lines and the part phrases; repeats numbered from the front left ----------
const PART_OF = (name) => {
  let m;
  if ((m = /^leg \d$|^hub$/.exec(name))) return "base";
  if ((m = /^caster (?:wheels|hood) (\d)$/.exec(name))) return ["caster", m[1]];
  if ((m = /^arm (?:bar|pad) (left|right)$/.exec(name))) return ["arm", m[1]];
  return { "seat cushion": "seat", "back cushion": "back", "back frame": "back", "back mesh": "back" }[name] ?? name;
};

export function build(spec, opts = {}) {
  const model = buildModel(spec, opts);
  nameParts(model.group, PART_OF);
  return model;
}
