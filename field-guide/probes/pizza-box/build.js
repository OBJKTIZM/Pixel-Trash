// Probe: pizza box, first round, then quick checks on drafts 0.3 and 0.4. Builds every variant, state and two damages from
// spec.json, and measures them back. Built only from the spec, the shared lists, the builder notes, the map and the folded
// sheet recipe page (mailer style).
// Each "guess N" is explained in the report.
//
// How it works: every piece of the mailer is laid out on the flat sheet first (recipe step 2), as a slab one board thick,
// outside face up. The texture is that flat sheet (recipe step 6). Each state then moves every piece by one turn and shift
// (recipe step 4): folded shut, lid open, or the whole sheet lying flat. Nothing stretches, so every piece keeps its size.
import { THREE, mm, resolve, points, upright, nameParts, marker } from "../tools/probe.js";

export const damages = ["flattened", "torn"];   // the spec's two (draft 0.4 drops sagged: the double walls stay stiff)
export const showcase = ["14 inch", "10 inch", "17 by 12 inch"];   // the default, the small one, the rectangular one
// Triangle steps (builder notes). A box of flat panels has no rings, rounds or round parts. The thumb notch was the only step
// in the first round (rule 1, printed); the builder notes now keep a cut that shapes the outline modeled at every step, so
// there is no step down, and nothing to add going up (guess 11). The model as built is the only step.
export const ladder = { down: [], up: [] };

// The texture, in UV terms (recipe step 6): the flat sheet's outside faces on the top half, the inside faces in the same order
// under them, then one strip for the cut edges, one for the fold edges (guess 8), and a spot for broken edges.
const OUT = [0.004, 0.532, 0.996, 0.996], IN = [0.004, 0.062, 0.996, 0.526];
const CUT_V = [0.034, 0.054], FOLD_V = [0.008, 0.028], STRIP_U = 0.004;
const BROKEN = [0.8, 0.008, 0.996, 0.054];
export const brokenSpot = BROKEN;

const NOTCH_SIDES = 12;   // recipe step 5 (draft 0.4, settles guess 6): a round cut takes 12 sides, so the half circle is 6 pieces
const V = (x, y, z) => new THREE.Vector3(x, y, z);
// The notch's edge, as [x, depth] from the wall's top edge, x ascending. Builder notes: a hole is measured at its flats, so the
// polygon's flats sit on the notch's radius and its corners reach past it. Turned half a side, so the top edge crosses two flats
// at their middles and the notch is exactly as wide as its size there: a short straight drop at each end, then 6 corners.
function notchArc(r) {
  const R = r / Math.cos(Math.PI / NOTCH_SIDES), pts = [[-r, 0]];
  for (let i = 0; i < NOTCH_SIDES / 2; i++) { const f = Math.PI - Math.PI / NOTCH_SIDES - (i * 2 * Math.PI) / NOTCH_SIDES; pts.push([R * Math.cos(f), R * Math.sin(f)]); }
  pts.push([r, 0]);
  return pts;
}

// Colors. guess 10: what the spec's color words look like; the board's core seen at a cut edge, and the printed notch.
const COLOR = { white: "#ebe7dc", brown: "#a87c4e", red: "#b5302a", black: "#1e1c1a", green: "#2f6a3c" };
const CORE = "#b8925f", WAVE = "#6e5030", NOTCH = "#2a2018";   // NOTCH: the dark printed on the tuck flap behind the notch
// Each zone's color: the `tints` option first, then a pick sent by zone name (unless a pick has that name), then the variant's
// own tints, then the spec's. Each list's first word is its default.
function tintsOf(facts, variant, picks = {}, tints = {}) {
  const own = { ...(facts.tints || {}), ...(facts.variants?.[variant]?.tints || {}) }, out = {};
  for (const [zone, words] of Object.entries(own)) {
    const word = tints[zone] ?? (facts.picks?.[zone] == null ? picks[zone] : undefined) ?? String(words).split(/\s+or\s+|,\s*/)[0].trim();
    out[zone] = COLOR[word] ?? (/^#[0-9a-f]{6}$/i.test(word) ? word : "#888888");
  }
  return out;
}
const shade = (hex, f) => "#" + [1, 3, 5].map((i) => Math.min(255, Math.round(parseInt(hex.slice(i, i + 2), 16) * f)).toString(16).padStart(2, "0")).join("");

// Every length the build needs, in metres, from the sizes alone.
function dims(s) {
  const t = mm(s.board), L = mm(s.length), W = mm(s.width), H = mm(s.height);
  // Recipe step 1 (proposed): the outside is two boards more at the front and sides, one at the back, one each for floor and lid.
  const Lo = L + 4 * t, Wo = W + 3 * t, Ht = H + 2 * t;
  // Recipe step 3 and Defaults, mailer (draft 0.3; settles guesses 1 and 2): every wall and each layer of a two-layer wall
  // stands the inside height. The front and back walls run the whole outside length, the side walls fit between them (the
  // inside width long), and the corners aren't joined. The lid lies on the walls' tops: the outside length across, the outside
  // width deep.
  const hw = H, hb = H, wl = Wo;
  const ft = 0.8 * H, fs = 0.6 * H;   // recipe Defaults: the tuck flap 0.8 of the inside height deep, the side flaps 0.6
  const r = H / 2;                    // the spec (draft 0.3): the notch is as wide as the inside height
  const Lz1 = -Wo / 2 - hb, Lz0 = Lz1 - wl;   // the lid on the flat sheet: its hinge edge, and its front edge
  return { t, L, W, H, Lo, Wo, Ht, hw, hb, wl, ft, fs, r, Lz0, Lz1 };
}

// The pieces on the flat sheet (recipe step 2: front wall's two layers, floor, back wall, lid, tuck flap, the side walls' two
// layers off the floor and the side flaps off the lid). `rect` is [x0, x1, z0, z1] on the sheet, outside face up, the front
// wall's layers toward +z. O, ea, eb, ec place it shut: a point a along the sheet's x, b along its z and c up through the board
// goes to O + a ea + b eb + c ec, so c = board is the outside face. `edges` says which sides are folds and which are cut.
// `shut` says what shows on the shut box (builder notes: insides aren't modeled unless seen): the outside face, only its edges, or
// nothing. `hide` lists the edges a shut box hides wholly (builder notes: faces hidden by a closure are left out): the walls'
// tops under the lid, the walls' feet on the floor, and the side walls' ends against the front and back walls.
function piecesOf(d) {
  const { t, L, W, Lo, Wo, H, hw, fs, ft, Lz0, Lz1 } = d;
  const P = (name, rect, O, ea, eb, ec, edges, extra = {}) => ({ name, rect, O, ea, eb, ec, edges, hide: [], ...extra });
  const F = "fold", C = "cut";
  const zs0 = -Wo / 2 + t, zs1 = Wo / 2 - 2 * t;   // the side walls fit between the back wall and the front wall's inner layer
  return [
    P("floor", [-Lo / 2, Lo / 2, -Wo / 2, Wo / 2], V(Lo / 2, t, -Wo / 2), V(-1, 0, 0), V(0, 0, 1), V(0, -1, 0), { z0: F, z1: F, x0: F, x1: F }, { shut: "out", role: "floor" }),
    P("front outer", [-Lo / 2, Lo / 2, Wo / 2, Wo / 2 + hw], V(Lo / 2, t, Wo / 2 - t), V(-1, 0, 0), V(0, 1, 0), V(0, 0, 1), { z0: F, z1: F, x0: C, x1: C }, { bite: "z1", shut: "out", role: "front", hide: ["z0", "z1"] }),
    P("front inner", [-Lo / 2, Lo / 2, Wo / 2 + hw, Wo / 2 + 2 * hw], V(Lo / 2, t + H, Wo / 2 - t), V(-1, 0, 0), V(0, -1, 0), V(0, 0, -1), { z0: F, z1: C, x0: C, x1: C }, { bite: "z0", shut: "edges", role: "front", hide: ["z0", "z1"] }),
    P("back wall", [-Lo / 2, Lo / 2, Lz1, -Wo / 2], V(Lo / 2, t + H, -Wo / 2 + t), V(-1, 0, 0), V(0, -1, 0), V(0, 0, -1), { z0: F, z1: F, x0: C, x1: C }, { shut: "out", role: "back", hide: ["z0", "z1"] }),
    P("lid", [-Lo / 2, Lo / 2, Lz0, Lz1], V(Lo / 2, t + H, Wo / 2), V(-1, 0, 0), V(0, 0, -1), V(0, 1, 0), { z0: F, z1: F, x0: F, x1: F }, { lid: true, shut: "out", role: "lid" }),
    // Recipe step 3, mailer: the tuck flap and side flaps fold down on fold lines two boards in from the lid's edges, over the
    // walls' inside faces. The fold takes up those two boards (recipe, draft 0.4; settles guess 19): on the sheet each flap
    // joins the lid's edge, and shut it hangs from the lid's underside, two boards in. The spec (draft 0.4; settles guess 20):
    // the tuck flap is the inside length long.
    P("tuck flap", [-L / 2, L / 2, Lz0 - ft, Lz0], V(L / 2, t + H - ft, Wo / 2 - 3 * t), V(-1, 0, 0), V(0, 1, 0), V(0, 0, 1), { z0: C, z1: F, x0: C, x1: C }, { lid: true, shut: "out", role: "lid", hide: ["z0", "z1", "x0", "x1"] }),
    // Recipe Defaults: each side flap is the inside width long, less one board at each end (settles guess 4)
    P("side flap left", [Lo / 2, Lo / 2 + fs, Lz0 + 3 * t, Lz1 - 2 * t], V(-Lo / 2 + 3 * t, t + H, Wo / 2 - 3 * t), V(0, -1, 0), V(0, 0, -1), V(-1, 0, 0), { x0: F, x1: C, z0: C, z1: C }, { lid: true, shut: "none", role: "lid" }),
    P("side flap right", [-Lo / 2 - fs, -Lo / 2, Lz0 + 3 * t, Lz1 - 2 * t], V(Lo / 2 - 3 * t, t + H - fs, Wo / 2 - 3 * t), V(0, 1, 0), V(0, 0, -1), V(1, 0, 0), { x1: F, x0: C, z0: C, z1: C }, { lid: true, shut: "none", role: "lid" }),
    P("side outer left", [Lo / 2, Lo / 2 + hw, zs0, zs1], V(-Lo / 2 + t, t, zs0), V(0, 1, 0), V(0, 0, 1), V(-1, 0, 0), { x0: F, x1: F, z0: C, z1: C }, { shut: "out", role: "left", hide: ["x0", "x1", "z0", "z1"] }),
    P("side inner left", [Lo / 2 + hw, Lo / 2 + 2 * hw, zs0, zs1], V(-Lo / 2 + t, t + H, zs0), V(0, -1, 0), V(0, 0, 1), V(1, 0, 0), { x0: F, x1: C, z0: C, z1: C }, { shut: "edges", role: "left", hide: ["x0", "x1", "z0", "z1"] }),
    P("side outer right", [-Lo / 2 - hw, -Lo / 2, zs0, zs1], V(Lo / 2 - t, t + H, zs0), V(0, -1, 0), V(0, 0, 1), V(1, 0, 0), { x1: F, x0: F, z0: C, z1: C }, { shut: "out", role: "right", hide: ["x0", "x1", "z0", "z1"] }),
    P("side inner right", [-Lo / 2 - 2 * hw, -Lo / 2 - hw, zs0, zs1], V(Lo / 2 - t, t, zs0), V(0, 1, 0), V(0, 0, 1), V(-1, 0, 0), { x1: F, x0: C, z0: C, z1: C }, { shut: "edges", role: "right", hide: ["x0", "x1", "z0", "z1"] }),
  ];
}

// The matrix that takes a piece from the flat sheet to its place shut. Checks that it is a turn, never a mirror.
function foldMatrix(p) {
  const { O, ea, eb, ec } = p, [x0, , z0] = p.rect;
  if (ea.clone().cross(eb).add(ec).length() > 1e-9) throw new Error(`${p.name}: its fold would mirror it`);
  const T = O.clone().addScaledVector(ea, -x0).addScaledVector(eb, -z0);
  return new THREE.Matrix4().set(ea.x, ec.x, eb.x, T.x, ea.y, ec.y, eb.y, T.y, ea.z, ec.z, eb.z, T.z, 0, 0, 0, 1);
}

// The flat sheet's extent, and where a point of it lands on the texture: its length (z) along u, its width (x) along v.
function layoutOf(d, pieces) {
  const xs = pieces.flatMap((p) => p.rect.slice(0, 2)), zs = pieces.flatMap((p) => p.rect.slice(2));
  const xmin = Math.min(...xs), xmax = Math.max(...xs), zmin = Math.min(...zs), zmax = Math.max(...zs);
  const sc = Math.min((OUT[2] - OUT[0]) / (zmax - zmin), (OUT[3] - OUT[1]) / (xmax - xmin));   // UV per metre
  const at = (rect) => (x, z) => [rect[0] + (z - zmin) * sc, rect[1] + (x - xmin) * sc];
  return { xmin, xmax, zmin, zmax, sc, out: at(OUT), in: at(IN), cx: (xmin + xmax) / 2, cz: (zmin + zmax) / 2 };
}

// A four-cornered face, split nu by nv. Faces the side (p10 - p00) × (p01 - p00) points to. UVs are bilinear, like the points.
function quad(p00, p10, p01, p11, t00, t10, t01, t11, nu = 1, nv = 1) {
  const pos = [], uv = [], idx = [];
  const mix = (a, b, c, e, s, q) => a.map((_, k) => a[k] * (1 - s) * (1 - q) + b[k] * s * (1 - q) + c[k] * (1 - s) * q + e[k] * s * q);
  const P = [p00, p10, p01, p11].map((p) => [p.x, p.y, p.z]);
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
    const s = i / nu, q = j / nv;
    pos.push(...mix(...P, s, q)); uv.push(...mix(t00, t10, t01, t11, s, q));
  }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const k = j * (nu + 1) + i, r = k + nu + 1; idx.push(k, k + 1, r + 1, k, r + 1, r); }
  return { pos, uv, idx };
}

// A piece's outline on the sheet: the cells its faces are made of, and the segments of its edges. A front layer has the thumb
// notch bitten out of its edge at the roll (the spec: a half circle cut down through both layers from the middle of the front
// wall's top edge). Each edge segment knows its side, so a shut box can leave out the edges it hides.
function outlineOf(p, d, grid) {
  const [x0, x1, z0, z1] = p.rect, r = d.r, cells = [], segs = [];
  const bite = p.bite || null;
  const arc = notchArc(d.r);   // x ascending
  const lo = (x, dep) => (bite === "z0" ? z0 + dep : z0), hi = (x, dep) => (bite === "z1" ? z1 - dep : z1);
  const plain = (xa, xb, nx) => cells.push({ xa, xb, loA: z0, hiA: z1, loB: z0, hiB: z1, nx, nz: grid.nz });
  if (bite) {
    plain(x0, -r, Math.max(1, Math.round(grid.nx / 2)));
    for (let i = 0; i < arc.length - 1; i++) {
      const [xa, da] = arc[i], [xb, db] = arc[i + 1];
      if (Math.abs(xb - xa) < 1e-9) continue;   // the straight drop at each end fills nothing
      cells.push({ xa, xb, loA: lo(xa, da), hiA: hi(xa, da), loB: lo(xb, db), hiB: hi(xb, db), nx: 1, nz: grid.nz });
    }
    plain(r, x1, Math.max(1, Math.round(grid.nx / 2)));
  } else plain(x0, x1, grid.nx);
  // Edges, walked so each faces outward: (Q - P) × up. Straight edges map from the strip's start; the notch's arc runs on along it.
  const seg = (P, Q, kind, n = 1, s0 = 0, side = null) => segs.push({ P, Q, kind, n, s0, side });
  const arcSegs = (zOf, descending) => {
    const pts = arc.map(([x, dep]) => [x, zOf(dep)]);
    if (descending) pts.reverse();
    let s = 0;
    for (let i = 0; i < pts.length - 1; i++) { seg(pts[i], pts[i + 1], "notch", 1, s, "notch"); s += Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]); }
  };
  if (bite === "z0") { seg([x1, z0], [r, z0], p.edges.z0, grid.nx, 0, "z0"); arcSegs((dep) => z0 + dep, true); seg([-r, z0], [x0, z0], p.edges.z0, grid.nx, 0, "z0"); }
  else seg([x1, z0], [x0, z0], p.edges.z0, grid.nx, 0, "z0");
  seg([x0, z0], [x0, z1], p.edges.x0, grid.nz, 0, "x0");
  if (bite === "z1") { seg([x0, z1], [-r, z1], p.edges.z1, grid.nx, 0, "z1"); arcSegs((dep) => z1 - dep, false); seg([r, z1], [x1, z1], p.edges.z1, grid.nx, 0, "z1"); }
  else seg([x0, z1], [x1, z1], p.edges.z1, grid.nx, 0, "z1");
  seg([x1, z1], [x1, z0], p.edges.x1, grid.nz, 0, "x1");
  return { cells, segs };
}

// Torn (the spec, draft 0.4): the lid torn off along its hinge, its tuck flap and side flaps with it, leaving a ragged strip 0.1
// to 0.4 of the height deep on the back wall's top. guess 13 (now only this): the strip is ragged in 12 steps. Its ragged edge
// shows on the spot kept for broken edges.
function tornStrip(d, lidPiece) {
  const [x0, x1] = lidPiece.rect, z1 = d.Lz1, n = 12, cells = [], segs = [];
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const xs = Array.from({ length: n + 1 }, (_, i) => x0 + ((x1 - x0) * i) / n), deep = xs.map(() => d.H * (0.1 + 0.3 * rnd()));
  for (let i = 0; i < n; i++) cells.push({ xa: xs[i], xb: xs[i + 1], loA: z1 - deep[i], hiA: z1, loB: z1 - deep[i + 1], hiB: z1, nx: 1, nz: 1 });
  segs.push({ P: [x0, z1 - deep[0]], Q: [x0, z1], kind: "cut", n: 1, s0: 0 });
  segs.push({ P: [x0, z1], Q: [x1, z1], kind: "fold", n: 1, s0: 0 });
  segs.push({ P: [x1, z1], Q: [x1, z1 - deep[n]], kind: "cut", n: 1, s0: 0 });
  let s = 0;
  const total = xs.slice(1).reduce((a, x, i) => a + Math.hypot(x - xs[i], deep[i + 1] - deep[i]), 0);
  for (let i = n; i > 0; i--) { const len = Math.hypot(xs[i] - xs[i - 1], deep[i] - deep[i - 1]); segs.push({ P: [xs[i], z1 - deep[i]], Q: [xs[i - 1], z1 - deep[i - 1]], kind: "broken", n: 1, s0: s, total }); s += len; }
  return { ...lidPiece, name: "torn strip", custom: { cells, segs } };
}

// One piece's meshes: [name, faces, part] for its faces and folds, its cut edges, and its notch's edge.
function pieceFaces(p, d, lay, { inside, grid }) {
  const mode = inside ? "all" : p.shut;
  if (mode === "none") return [];
  const g = grid(p), t = d.t;
  const { cells, segs } = p.custom || outlineOf(p, d, g);
  const faces = [], cuts = [], notch = [];
  const P = (x, y, z) => V(x, y, z);
  if (mode !== "edges") for (const c of cells)   // the outside face first: measuring reads the lid's from its first points
    faces.push(quad(P(c.xa, t, c.loA), P(c.xa, t, c.hiA), P(c.xb, t, c.loB), P(c.xb, t, c.hiB), lay.out(c.xa, c.loA), lay.out(c.xa, c.hiA), lay.out(c.xb, c.loB), lay.out(c.xb, c.hiB), c.nz, c.nx));
  if (mode === "all") for (const c of cells)
    faces.push(quad(P(c.xa, 0, c.loA), P(c.xb, 0, c.loB), P(c.xa, 0, c.hiA), P(c.xb, 0, c.hiB), lay.in(c.xa, c.loA), lay.in(c.xb, c.loB), lay.in(c.xa, c.hiA), lay.in(c.xb, c.hiB), c.nx, c.nz));
  for (const sg of segs) {
    if (!inside && p.hide.includes(sg.side)) continue;   // hidden on the shut box
    const len = Math.hypot(sg.Q[0] - sg.P[0], sg.Q[1] - sg.P[1]);
    if (len < 1e-9) continue;
    let u0, u1, v;
    if (sg.kind === "broken") { const w = BROKEN[2] - BROKEN[0]; u0 = BROKEN[0] + (w * sg.s0) / sg.total; u1 = BROKEN[0] + (w * (sg.s0 + len)) / sg.total; v = [BROKEN[1], BROKEN[3]]; }
    else { u0 = STRIP_U + sg.s0 * lay.sc; u1 = STRIP_U + (sg.s0 + len) * lay.sc; v = sg.kind === "fold" ? FOLD_V : CUT_V; }   // recipe step 6: each cut edge from the strip's start, for its own length
    const f = quad(P(sg.P[0], 0, sg.P[1]), P(sg.Q[0], 0, sg.Q[1]), P(sg.P[0], t, sg.P[1]), P(sg.Q[0], t, sg.Q[1]), [u0, v[0]], [u1, v[0]], [u0, v[1]], [u1, v[1]], sg.n, 1);
    (sg.kind === "fold" || sg.kind === "broken" ? faces : sg.kind === "notch" ? notch : cuts).push(f);
  }
  const out = [];
  if (faces.length) out.push([p.name, faces, "body"]);
  if (cuts.length) out.push([`${p.name} cut edges`, cuts, "corrugated edges"]);
  if (notch.length) out.push([`${p.name} notch`, notch, "thumb notch"]);
  return out;
}

function geometry(faces, matrix) {
  const pos = [], uv = [], idx = [];
  for (const f of faces) { const base = pos.length / 3; pos.push(...f.pos); uv.push(...f.uv); idx.push(...f.idx.map((i) => i + base)); }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.applyMatrix4(matrix);
  return g;
}

// How finely each piece is split for a damage. guess 12: only the faces a damage bends are split: flattened's lid 6 by 6, for
// its creases. (Sagged, the one damage the recipe's grid was for, is gone in draft 0.4.)
function gridFor(damage) {
  if (damage === "flattened") return (p) => (p.name === "lid" ? { nx: 6, nz: 6 } : { nx: 1, nz: 1 });
  return () => ({ nx: 1, nz: 1 });
}

// Damage (shared lists' Damage shapes, recipe step 7, the spec's own words), moving the shut box's points.
function hurt(damage, d, role, isLid, g) {
  const p = g.attributes.position, { t, H, Ht, Lo, Wo, L, W } = d;
  if (damage === "flattened") {
    // Shared lists: down to about a fifth of the height, about 1.3 times as wide. The spec (draft 0.3, settles guess 14): the
    // front and side walls fall outward (a wall fallen flat adds its height on each side, about 1.3 times the length), the back
    // wall and the lid's flaps fold under the lid. The floor and lid keep their board. The spec's random creases: guess 15,
    // three straight ridges across the lid.
    const k = Math.max(0.05, (Ht / 5 - 2 * t) / H);
    const fy = (y) => (y <= t ? y : y <= H + t ? t + (y - t) * k : t + H * k + (y - H - t));
    let seed = 11;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const creases = [0, 1, 2].map(() => { const a = rnd() * Math.PI, c = (rnd() - 0.5) * 0.6; return { nx: Math.cos(a), nz: Math.sin(a), c: c * Math.min(Lo, Wo), amp: mm(3 + 3 * rnd()) }; });
    const w = Math.min(Lo, Wo) / 6;
    for (let i = 0; i < p.count; i++) {
      let x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      const out = Math.max(0, y - t);
      if (role === "front") z += out;
      if (role === "left") x -= out;
      if (role === "right") x += out;
      y = fy(y);
      if (isLid || role === "back") for (const c of creases) y += c.amp * Math.max(0, 1 - Math.abs(x * c.nx + z * c.nz - c.c) / w);
      p.setXYZ(i, x, Math.max(0, y), z);
    }
  }
  p.needsUpdate = true;
}

function buildModel(spec, { variant, state, damage = null, sizes: given = {}, picks = {}, switches = {}, tints = {}, step = 0, skip = [] }) {
  const facts = spec.facts;
  const r = resolve(facts, variant, given, { picks, switches }), s = r.sizes;
  state ??= r.states[0];
  const cls = spec.classes[variant]?.class ?? "medium";
  const d = dims(s);
  const flat = /\bflat\b/.test(state), open = /\bopen\b/.test(state);   // the spec's states: shut, lid open at lid angle, unfolded flat
  const angle = open ? THREE.MathUtils.degToRad(s["lid angle"]) : 0;
  const pieces = piecesOf(d);
  const lay = layoutOf(d, pieces);
  // The inside is modeled wherever it shows (recipe step 5): open, flat, and once the lid is torn off or the walls fall out.
  const inside = open || flat || damage === "torn" || damage === "flattened";
  const grid = gridFor(damage);
  let list = pieces;
  if (damage === "torn") list = [...pieces.filter((p) => !p.lid), tornStrip(d, pieces.find((p) => p.name === "lid"))];

  // Lid open: the lid and its flaps turn on the hinge, the back wall's top outside edge, keeping the flaps at right angles
  // to the lid (recipe step 4). Flat: the whole sheet, outside up, turned so the lid print reads from the front (guess 7),
  // and centered on its own footprint (guess 17).
  const hinge = new THREE.Matrix4().makeTranslation(0, d.Ht, -d.Wo / 2).multiply(new THREE.Matrix4().makeRotationX(-angle)).multiply(new THREE.Matrix4().makeTranslation(0, -d.Ht, d.Wo / 2));
  const flatM = new THREE.Matrix4().makeRotationY(Math.PI).multiply(new THREE.Matrix4().makeTranslation(-lay.cx, 0, -lay.cz));
  const placeOf = (p) => (flat ? flatM.clone() : p.lid && open ? hinge.clone().multiply(foldMatrix(p)) : foldMatrix(p));

  const texSize = spec.shared.classTable[cls].texture;
  const tint = tintsOf(facts, variant, picks, tints);
  const canvas = sheetCanvas(texSize, (ctx) => paint(ctx, texSize, d, lay, { tint }));
  const normals = sheetCanvas(texSize, (ctx) => paintFolds(ctx, texSize, d, lay));
  const map = new THREE.CanvasTexture(canvas), normalMap = new THREE.CanvasTexture(normals);
  map.colorSpace = THREE.SRGBColorSpace; normalMap.colorSpace = THREE.NoColorSpace; map.anisotropy = normalMap.anisotropy = 4;
  const mat = new THREE.MeshStandardMaterial({ name: r.material, map, normalMap, normalScale: new THREE.Vector2(0.6, 0.6), roughness: 0.9, metalness: 0 });

  const group = new THREE.Group();
  group.name = "pizza box";
  for (const p of list) for (const [name, faces, part] of pieceFaces(p, d, lay, { inside, grid })) {
    const g = geometry(faces, placeOf(p));
    if (damage) hurt(damage, d, p.role, !!p.lid || p.name === "torn strip", g);
    g.computeVertexNormals();
    const m = new THREE.Mesh(g, mat);
    m.name = name; m.userData.partName = part;
    group.add(m);
  }

  // Markers (builder notes, "Naming and markers"): the lid print, printed on the lid's top; and, new in the builder notes, the
  // thumb notch, a cut, named by the cut so a click finds its size. Placed in the middle of the notch, on the front wall.
  const lidPiece = pieces.find((p) => p.name === "lid"), front = pieces.find((p) => p.name === "front outer");
  const at = (p, x, z) => V(x, d.t, z).applyMatrix4(placeOf(p)).toArray();
  if (damage !== "torn") group.add(marker("lid print", at(lidPiece, 0, d.Lz0 + 0.5 * d.wl), "body"));
  group.add(marker("thumb notch", at(front, 0, front.rect[3] - d.r / 2), "body"));

  // The sizes this model should have: the spec's, the recipe's outside sums when shut, and the printed details' places.
  const sizes = { length: s.length, width: s.width, height: s.height, board: s.board };
  if (open) sizes["lid angle"] = s["lid angle"];
  const Lo = s.length + 4 * s.board, Wo = s.width + 3 * s.board;
  if (!open && !flat) Object.assign(sizes, { "outside length": Lo, "outside width": Wo, "outside height": s.height + 2 * s.board });
  // Must-have 2 and the recipe's Defaults: the lid as wide as the box, the outside length across and the outside width deep.
  if (!open) Object.assign(sizes, { "lid across": Lo, "lid deep": Wo });
  if (!open && !flat) sizes["lid underside to walls' tops"] = 0;   // the lid lies on the walls
  if (flat) sizes["side flap length"] = s.width - 2 * s.board;
  // The lid print (the spec, draft 0.3; settles guess 5): from 0.2 to 0.8 of the way across along the hinge, from 0.35 to 0.65
  // of the way back from the front edge, on the lid's top face (shared lists, Labels: shares of the face it lies on).
  Object.assign(sizes, { "lid print across": 0.6 * Lo, "lid print from front": 0.35 * Wo, "lid print deep": 0.3 * Wo });
  sizes["thumb notch width"] = s.height;   // the spec (draft 0.3): as wide as the inside height
  // The spec (draft 0.4): the tuck flap the inside length long, and printed dark in the notch's shape run two boards deeper.
  // The notch's middle is a flat at half the height down, so the dark reaches half the height and two boards down the flap.
  Object.assign(sizes, { "tuck flap length": s.length, "notch dark depth": s.height / 2 + 2 * s.board });

  const frontUV = flat ? lay.out(0, d.Lz0 + 0.5 * d.wl) : lay.out(0, front.rect[2] + 0.3 * d.hw);
  return { group, canvas, texSize, named: [], material: r.material, sizes, state, tint, flat, open, frontUV, frontMesh: flat ? "lid" : "front outer" };
}

// ---------- The texture ----------

function sheetCanvas(size, draw) {
  const c = document.createElement("canvas");
  c.width = c.height = size;
  const ctx = c.getContext("2d", { willReadFrequently: true });
  ctx.translate(0, size); ctx.scale(1, -1);   // draw in UV terms: y = v * size
  draw(ctx);
  return c;
}
const fill = (ctx, n, [u0, v0, u1, v1], color) => { ctx.fillStyle = color; ctx.fillRect(u0 * n, v0 * n, (u1 - u0) * n, (v1 - v0) * n); };

function paint(ctx, n, d, lay, { tint }) {
  ctx.fillStyle = "#808080"; ctx.fillRect(0, 0, n, n);
  fill(ctx, n, OUT, tint.outside); fill(ctx, n, IN, tint.inside);
  // The fold edges: the outside face bent round, a shade darker. The cut edges: the board's core with its flutes as a wave,
  // about one wave for every two boards (recipe step 5 and Defaults), the same size on every edge.
  fill(ctx, n, [STRIP_U, FOLD_V[0], 0.79, FOLD_V[1]], shade(tint.outside, 0.86));
  const wave = (u0, u1, v0, v1) => {
    fill(ctx, n, [u0, v0, u1, v1], CORE);
    const mid = ((v0 + v1) / 2) * n, amp = (v1 - v0) * n * 0.3, per = 2 * d.t * lay.sc * n;
    ctx.strokeStyle = WAVE; ctx.lineWidth = Math.max(1, n / 1024); ctx.beginPath();
    for (let x = u0 * n; x <= u1 * n; x += 0.25) { const y = mid + Math.sin(((x - u0 * n) / per) * 2 * Math.PI) * amp; x === u0 * n ? ctx.moveTo(x, y) : ctx.lineTo(x, y); }
    ctx.stroke();
  };
  wave(STRIP_U, 0.79, CUT_V[0], CUT_V[1]);
  wave(BROKEN[0], BROKEN[2], BROKEN[1], BROKEN[3]);
  // The lid print: a label of one ink color, the print tint (the spec), a frame on its band with plain block print (the spec's
  // placeholder). It reads from the front: on the sheet the lid's front edge is toward low z, so the text runs along -v.
  // Its band (draft 0.3): 0.2 to 0.8 of the way across the lid, 0.35 to 0.65 of the way back from its front edge.
  const [ua, va] = lay.out(-0.3 * d.Lo, d.Lz0 + 0.35 * d.wl), [ub, vb] = lay.out(0.3 * d.Lo, d.Lz0 + 0.65 * d.wl);
  const line = mm(5) * lay.sc * n;
  ctx.strokeStyle = tint.print; ctx.lineWidth = line;
  ctx.strokeRect(ua * n + line / 2, va * n + line / 2, (ub - ua) * n - line, (vb - va) * n - line);
  ctx.save();
  ctx.translate(((ua + ub) / 2) * n, ((va + vb) / 2) * n); ctx.rotate(-Math.PI / 2);
  const text = "HOT AND FRESH";   // guess 9: the spec's own example words, as plain block print
  let px = (ub - ua) * n * 0.42;
  ctx.font = `800 ${px}px sans-serif`;
  const wide = ctx.measureText(text).width, room = (vb - va) * n * 0.82;
  if (wide > room) { px *= room / wide; ctx.font = `800 ${px}px sans-serif`; }
  ctx.fillStyle = tint.print; upright(ctx, text, 0, 0);
  ctx.restore();
  // The spec (draft 0.4; settles guess 21): the tuck flap printed dark in the notch's shape run two boards deeper. Shut, the
  // flap hangs from the lid's underside against the front wall's inner layer, so the notch's top edge sits on the flap's fold
  // line (sheet z = Lz0) and its depth runs down the flap.
  const pts = notchArc(d.r).map(([x, dep]) => lay.out(x, d.Lz0 - (dep > 0 ? dep + 2 * d.t : 0)));
  const [c0u, c0v] = lay.out(-d.L / 2, d.Lz0 - d.ft), [c1u, c1v] = lay.out(d.L / 2, d.Lz0);
  ctx.save();
  ctx.beginPath(); ctx.rect(Math.min(c0u, c1u) * n, Math.min(c0v, c1v) * n, Math.abs(c1u - c0u) * n - 1, Math.abs(c1v - c0v) * n); ctx.clip();   // the flap only, a texel short of the lid
  ctx.fillStyle = NOTCH; ctx.beginPath();
  pts.forEach(([u, v], i) => (i ? ctx.lineTo(u * n, v * n) : ctx.moveTo(u * n, v * n)));
  ctx.closePath(); ctx.fill();
  ctx.restore();
}

// The normal map: flat, with a shallow groove along every fold line of the sheet (recipe step 5).
function paintFolds(ctx, n, d, lay) {
  ctx.fillStyle = "rgb(128,128,255)"; ctx.fillRect(0, 0, n, n);
  const g = Math.max(1, (2 * n) / 1024), tilt = 0.5, zz = Math.sqrt(1 - tilt * tilt);
  const color = (x, y) => `rgb(${Math.round((x + 1) * 127.5)},${Math.round((y + 1) * 127.5)},${Math.round((zz + 1) * 127.5)})`;
  const { t, L, Lo, Wo, hw, Lz0, Lz1 } = d;
  const zs0 = -Wo / 2 + t, zs1 = Wo / 2 - 2 * t;
  const across = [[Wo / 2, -Lo / 2, Lo / 2], [Wo / 2 + hw, -Lo / 2, Lo / 2], [-Wo / 2, -Lo / 2, Lo / 2], [Lz1, -Lo / 2, Lo / 2], [Lz0, -L / 2, L / 2]];   // z, x from, x to
  const along = [[Lo / 2, zs0, zs1], [-Lo / 2, zs0, zs1], [Lo / 2 + hw, zs0, zs1], [-Lo / 2 - hw, zs0, zs1], [Lo / 2, Lz0 + 3 * t, Lz1 - 2 * t], [-Lo / 2, Lz0 + 3 * t, Lz1 - 2 * t]];   // x, z from, z to
  for (const at of [lay.out, lay.in]) {
    for (const [z, xa, xb] of across) {
      const [u, v0] = at(xa, z), [, v1] = at(xb, z);
      ctx.fillStyle = color(tilt, 0); ctx.fillRect(u * n - g, v0 * n, g, (v1 - v0) * n);
      ctx.fillStyle = color(-tilt, 0); ctx.fillRect(u * n, v0 * n, g, (v1 - v0) * n);
    }
    for (const [x, za, zb] of along) {
      const [u0, v] = at(x, za), [u1] = at(x, zb);
      ctx.fillStyle = color(0, tilt); ctx.fillRect(u0 * n, v * n - g, (u1 - u0) * n, g);
      ctx.fillStyle = color(0, -tilt); ctx.fillRect(u0 * n, v * n, (u1 - u0) * n, g);
    }
  }
}

// ---------- Measuring ----------

const extent = (group, test) => {
  const P = points(group, (o) => test(o.name));
  const lo = (k) => Math.min(...P.map((q) => q[k])), hi = (k) => Math.max(...P.map((q) => q[k]));
  return { min: { x: lo("x"), y: lo("y"), z: lo("z") }, max: { x: hi("x"), y: hi("y"), z: hi("z") }, span: (k) => (hi(k) - lo(k)) * 1000, P };
};

// The lid print's band, read back from the texture along the lid's own UVs: how far across, and where front to back.
function lidPrint(model) {
  const mesh = model.group.getObjectByName("lid");
  if (!mesh) return null;
  const pos = mesh.geometry.attributes.position, uv = mesh.geometry.attributes.uv, n = model.texSize;
  const p = [0, 1, 2, 3].map((i) => V(pos.getX(i), pos.getY(i), pos.getZ(i))), t = [0, 1, 2, 3].map((i) => [uv.getX(i), uv.getY(i)]);
  // The outside face's corners: 0 front edge one end, 1 hinge edge that end, 2 front edge the other end, 3 hinge the other end
  const across = p[0].distanceTo(p[2]) * 1000, deep = p[0].distanceTo(p[1]) * 1000;
  const data = model.canvas.getContext("2d").getImageData(0, 0, n, n).data;
  const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const ink = hex(model.tint.print), bg = hex(model.tint.outside), full = Math.hypot(...ink.map((c, i) => c - bg[i]));
  const cov = (col, row) => { const k = (row * n + col) * 4; return Math.max(0, Math.min(1, 1 - Math.hypot(data[k] - ink[0], data[k + 1] - ink[1], data[k + 2] - ink[2]) / full)); };
  // Along v (across the lid) at the band's middle depth, and along u (front to back) across its middle. A pixel covers [i, i + 1].
  const edges = (get, a, b) => {
    let lead = null, trail = null;
    for (let i = Math.min(a, b); i <= Math.max(a, b); i++) { const c = get(i); if (c > 0.05) { if (lead == null) lead = i + 1 - c; trail = i + c; } }
    return [lead, trail];
  };
  const uF = (t[0][0] + t[2][0]) / 2, uB = (t[1][0] + t[3][0]) / 2, vMid = (t[0][1] + t[2][1]) / 2, uMid = (uF + uB) / 2;
  const v0 = Math.min(t[0][1], t[2][1]), v1 = Math.max(t[0][1], t[2][1]);
  const col = Math.floor(uMid * n);
  const [r0, r1] = edges((row) => cov(col, row), Math.floor((1 - v1) * n), Math.floor((1 - v0) * n));
  const row = Math.floor((1 - vMid) * n);
  const [c0, c1] = edges((c) => cov(c, row), Math.floor(Math.min(uF, uB) * n), Math.floor(Math.max(uF, uB) * n));
  if (r0 == null || c0 == null) return { across: 0, fromFront: 0, deep: 0 };
  const perV = across / ((v1 - v0) * n), perU = deep / (Math.abs(uB - uF) * n);
  const near = uF < uB ? c0 / n : c1 / n;   // the band's edge nearer the front
  return { across: (r1 - r0) * perV, fromFront: Math.abs(near - uF) * n * perU, deep: (c1 - c0) * perU };
}

// The dark printed on the tuck flap behind the notch, read back from the texture: how far down the flap it reaches from the
// flap's fold, along the flap's middle.
function notchDark(model) {
  const mesh = model.group.getObjectByName("tuck flap");
  if (!mesh) return null;
  const pos = mesh.geometry.attributes.position, uv = mesh.geometry.attributes.uv, n = model.texSize;
  const p = [0, 1, 2].map((i) => V(pos.getX(i), pos.getY(i), pos.getZ(i))), t = [0, 1, 2, 3].map((i) => [uv.getX(i), uv.getY(i)]);
  // The outside face's corners: 0 free edge one end, 1 fold that end, 2 free edge the other end, 3 fold the other end
  const deep = p[0].distanceTo(p[1]) * 1000;
  const data = model.canvas.getContext("2d").getImageData(0, 0, n, n).data;
  const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const ink = hex(NOTCH), bg = hex(model.tint.outside), full = Math.hypot(...ink.map((c, i) => c - bg[i]));
  const uFold = (t[1][0] + t[3][0]) / 2, uFree = (t[0][0] + t[2][0]) / 2, row = Math.floor((1 - (t[0][1] + t[2][1]) / 2) * n);
  const cov = (col) => { const k = (row * n + col) * 4; return Math.max(0, Math.min(1, 1 - Math.hypot(data[k] - ink[0], data[k + 1] - ink[1], data[k + 2] - ink[2]) / full)); };
  const step = uFree > uFold ? 1 : -1, c0 = Math.floor(uFold * n), c1 = Math.floor(uFree * n);
  let reach = 0;
  for (let c = c0; c !== c1; c += step) { const k = cov(c); if (k > 0.05) reach = Math.abs((step > 0 ? c + k : c + 1 - k) - uFold * n); }
  return { depth: (reach * deep) / (Math.abs(uFree - uFold) * n) };
}

// Measures the sizes back from the mesh, and the lid print from the texture.
export function measure(model) {
  const { group, state } = model, out = {};
  if (model.flat) {
    const all = extent(group, () => true), board = all.span("y");
    out.length = { value: extent(group, (n) => n === "lid").span("x") - 4 * board, part: "the lid across, less four boards (recipe step 1)" };
    out.width = { value: extent(group, (n) => n === "floor").span("z") - 3 * board, part: "the floor less three boards (recipe step 1)" };
    out.height = { value: extent(group, (n) => n.startsWith("back wall")).span("z"), part: "the back wall, on the sheet" };
    out.board = { value: board, part: "the sheet's thickness" };
    out["flat sheet"] = { value: 0, part: `${all.span("x").toFixed(1)} × ${all.span("z").toFixed(1)} × ${board.toFixed(1)} mm` };
    out["side flap length"] = { value: extent(group, (n) => n === "side flap left").span("z"), part: "the left side flap, on the sheet" };
  } else {
    // Shut, the side walls' inner layers are wholly hidden and left out: then the inside is between the outer layers, less the
    // two inner layers' boards.
    const inner = extent(group, (n) => n.startsWith("side inner")).P, si = inner.length ? inner : extent(group, (n) => n.startsWith("side outer")).P;
    const less = inner.length ? 0 : 4 * extent(group, (n) => n === "floor").span("y");
    out.length = { value: (Math.min(...si.filter((q) => q.x > 0).map((q) => q.x)) - Math.max(...si.filter((q) => q.x < 0).map((q) => q.x))) * 1000 - less, part: inner.length ? "inside, between the side walls" : "inside, between the side walls' outside faces less four boards" };
    out.width = { value: (extent(group, (n) => n.startsWith("front inner")).min.z - extent(group, (n) => n.startsWith("back wall")).max.z) * 1000, part: "inside, back wall to front wall" };
    out.height = model.open
      ? { value: extent(group, (n) => n.startsWith("back wall")).span("y"), part: "inside, the back wall's height" }
      : { value: (extent(group, (n) => n === "lid").min.y - extent(group, (n) => n === "floor").max.y) * 1000, part: "inside, floor to lid" };
    out.board = { value: extent(group, (n) => n === "floor").span("y"), part: "the floor" };
    if (!model.open) {
      const all = extent(group, () => true);
      out["outside length"] = { value: all.span("x") }; out["outside width"] = { value: all.span("z") }; out["outside height"] = { value: all.span("y") };
      const walls = extent(group, (n) => /^(front outer|back wall|side outer)/.test(n) && !n.endsWith(" notch"));
      out["lid underside to walls' tops"] = { value: (extent(group, (n) => n === "lid").min.y - walls.max.y) * 1000, part: "the lid's lowest point less the walls' highest" };
    } else {
      // the lid's angle from shut, from its outside face's first triangle
      const g = group.getObjectByName("lid").geometry.attributes.position, q = [0, 1, 3].map((i) => V(g.getX(i), g.getY(i), g.getZ(i)));
      const nrm = q[1].clone().sub(q[0]).cross(q[2].clone().sub(q[0])).normalize();
      out["lid angle"] = { value: (Math.atan2(-nrm.z, nrm.y) * 180) / Math.PI, part: "the lid, degrees from shut" };
    }
  }
  if (!model.open && group.getObjectByName("lid")) {   // must-have 2: the lid as wide as the box (open, it leans: see the angle)
    const lid = extent(group, (n) => n === "lid");
    out["lid across"] = { value: lid.span("x"), part: "the lid" }; out["lid deep"] = { value: lid.span("z"), part: "the lid" };
  }
  const lp = lidPrint(model);
  if (lp) {
    out["lid print across"] = { value: lp.across, part: "from the texture, across the lid" };
    out["lid print from front"] = { value: lp.fromFront, part: "from the texture, the lid's front edge to the band" };
    out["lid print deep"] = { value: lp.deep, part: "from the texture, front to back" };
  }
  if (group.getObjectByName("tuck flap")) {
    out["tuck flap length"] = { value: extent(group, (n) => n === "tuck flap").span("x"), part: "the tuck flap, along the lid's front edge" };
    const nd = notchDark(model);
    out["notch dark depth"] = { value: nd.depth, part: "from the texture, down the tuck flap's middle from its fold" };
  }
  // The notch, a hole cut in an edge, is measured at its flats (builder notes, Measuring): its width across at the wall's top
  // edge, and twice the polygon's nearest flat from the circle's middle; its corners reach further.
  const nm = group.getObjectByName("front outer notch");
  if (nm) {
    // [across, depth below the top edge]: the wall stands in shut and open; flat, it lies with the notch biting toward +z
    const pa = nm.geometry.attributes.position, raw = [];
    for (let i = 0; i < pa.count; i++) raw.push(model.flat ? pa.getZ(i) : -pa.getY(i));
    const top = Math.min(...raw), pts = raw.map((w, i) => [pa.getX(i), w - top]), uniq = [];
    for (const q of pts) if (!uniq.some((u) => Math.hypot(u[0] - q[0], u[1] - q[1]) < 1e-7)) uniq.push(q);
    const around = uniq.map(([x, dep]) => [x, dep, Math.atan2(dep, x)]).sort((a, b) => b[2] - a[2]);   // the arc, from one end to the other
    const corners = 2 * Math.max(...around.map(([x, dep]) => Math.hypot(x, dep))) * 1000;
    let flat = Infinity;
    for (let i = 0; i < around.length - 1; i++) {   // each side's distance from the middle: |cross| / length
      const [ax, ay] = around[i], [bx, by] = around[i + 1], len = Math.hypot(bx - ax, by - ay);
      if (len > 1e-9) flat = Math.min(flat, Math.abs(ax * by - ay * bx) / len);
    }
    const across = (Math.max(...uniq.map((q) => q[0])) - Math.min(...uniq.map((q) => q[0]))) * 1000;
    out["thumb notch width"] = { corners, flats: Math.min(across, 2 * flat * 1000), at: "flats", part: "the notch's cut edge" };
  }
  return out;
}

// Sizes that can't fit together, for the range test. guess 16: the clashes this layout could have.
export function fits(spec, sizes) {
  const { sizes: s } = resolve(spec.facts, null, sizes);
  const problems = [];
  if (s.height > s.length + 4 * s.board) problems.push("the thumb notch is wider than the front wall");
  const notchDeep = s.height / 2 / Math.cos(Math.PI / NOTCH_SIDES);   // the notch's corners, below the top edge
  if (0.8 * s.height < notchDeep) problems.push("the tuck flap doesn't reach below the thumb notch, so the box shows inside");
  else if (0.8 * s.height < notchDeep + 2 * s.board) problems.push("the dark behind the notch runs off the tuck flap");
  if (0.6 * s.height > s.height) problems.push("the side flaps reach the floor");
  if (0.3 * (s.width + 3 * s.board) < 25) problems.push("the lid print band is under 25 mm deep, too small for letters that read at 2 m");
  return problems;
}

// Named parts: the box is one folded sheet, so every panel and flap is the body. Cut edges are the corrugated edges; the notch's
// edge is the thumb notch. The lid print and the thumb notch (a cut, builder notes) are markers too.
const PART_OF = (name, o) => (o.userData.marker ? name : o.userData.partName ?? "body");

export function build(spec, options = {}) {
  const model = buildModel(spec, options);
  nameParts(model.group, PART_OF);
  return model;
}
