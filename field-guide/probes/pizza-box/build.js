// Probe: pizza box, first round. Builds every variant, state and three damages from spec.json, and measures them back.
// Built only from the spec, the shared lists, the builder notes, the map and the folded sheet recipe page (mailer style).
// Each "guess N" is explained in the report.
//
// How it works: every piece of the mailer is laid out on the flat sheet first (recipe step 2), as a slab one board thick,
// outside face up. The texture is that flat sheet (recipe step 6). Each state then moves every piece by one turn and shift
// (recipe step 4): folded shut, lid open, or the whole sheet lying flat. Nothing stretches, so every piece keeps its size.
import { THREE, mm, resolve, points, upright, nameParts, marker, detailAt } from "../tools/probe.js";

export const damages = ["flattened", "torn", "sagged"];   // the spec's three
export const showcase = ["14 inch", "10 inch", "17 by 12 inch"];   // the default, the small one, the rectangular one
// Triangle steps (builder notes). A box of flat panels has no rings, rounds or round parts, so the only step is rule 1: the thumb
// notch, a fixed detail that isn't a must-have, moves into the texture. Going up there is nothing to add (guess 11).
export const ladder = {
  down: [{ rule: 1, what: "the thumb notch moves into the texture, printed dark on the front wall", set: { notch: "printed" } }],
  up: [],
};

// The texture, in UV terms (recipe step 6): the flat sheet's outside faces on the top half, the inside faces in the same order
// under them, then one strip for the cut edges, one for the fold edges (guess 8), and a spot for broken edges.
const OUT = [0.004, 0.532, 0.996, 0.996], IN = [0.004, 0.062, 0.996, 0.526];
const CUT_V = [0.034, 0.054], FOLD_V = [0.008, 0.028], STRIP_U = 0.004;
const BROKEN = [0.8, 0.008, 0.996, 0.054];
export const brokenSpot = BROKEN;

const NOTCH_SIDES = 12;   // guess 6: the notch is a half of a 12-sided circle, 6 pieces
const V = (x, y, z) => new THREE.Vector3(x, y, z);

// Colors. guess 10: what the spec's color words look like; the board's core seen at a cut edge, and the printed notch.
const COLOR = { white: "#ebe7dc", brown: "#a87c4e", red: "#b5302a", black: "#1e1c1a", green: "#2f6a3c" };
const CORE = "#b8925f", WAVE = "#6e5030", NOTCH = "#2a2018";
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
  // guess 1: the lid lies flush between the double walls, so the walls stand from the floor's top to the lid's top (H + t),
  // the back wall from the floor's top to the lid's underside (H), and the lid reaches from the back's outside to the front
  // wall's inside face (W + t). guess 2: the front wall runs the whole outside length; the side walls run from the back's
  // outside to the front wall's inside face; the back wall and lid fit between the side walls (the inside length).
  const hw = H + t, hb = H, wl = W + t;
  const ft = 0.8 * H, fs = 0.6 * H;   // recipe Defaults: the tuck flap 0.8 of the inside height deep, the side flaps 0.6
  const r = H / 2;                    // the spec: the notch is as wide as the box is tall. guess 3: "tall" is the height size
  const Lz1 = -Wo / 2 - hb, Lz0 = Lz1 - wl;   // the lid on the flat sheet: its hinge edge, and its front edge
  return { t, L, W, H, Lo, Wo, Ht, hw, hb, wl, ft, fs, r, Lz0, Lz1 };
}

// The pieces on the flat sheet (recipe step 2: front wall's two layers, floor, back wall, lid, tuck flap, the side walls' two
// layers off the floor and the side flaps off the lid). `rect` is [x0, x1, z0, z1] on the sheet, outside face up, the front
// wall's layers toward +z. O, ea, eb, ec place it shut: a point a along the sheet's x, b along its z and c up through the board
// goes to O + a ea + b eb + c ec, so c = board is the outside face. `edges` says which sides are folds and which are cut.
// `shut` says what shows on the shut box (builder notes: insides aren't modeled unless seen): the outside face, only its edges, or nothing.
function piecesOf(d) {
  const { t, L, Lo, Wo, Ht, H, hw, hb, wl, ft, fs, Lz0, Lz1 } = d;
  const P = (name, rect, O, ea, eb, ec, edges, extra = {}) => ({ name, rect, O, ea, eb, ec, edges, ...extra });
  const F = "fold", C = "cut";
  return [
    P("floor", [-Lo / 2, Lo / 2, -Wo / 2, Wo / 2], V(Lo / 2, t, -Wo / 2), V(-1, 0, 0), V(0, 0, 1), V(0, -1, 0), { z0: F, z1: F, x0: F, x1: F }, { shut: "out", role: "floor" }),
    P("front outer", [-Lo / 2, Lo / 2, Wo / 2, Wo / 2 + hw], V(Lo / 2, t, Wo / 2 - t), V(-1, 0, 0), V(0, 1, 0), V(0, 0, 1), { z0: F, z1: F, x0: C, x1: C }, { bite: "z1", shut: "out", role: "front" }),
    P("front inner", [-Lo / 2, Lo / 2, Wo / 2 + hw, Wo / 2 + 2 * hw], V(Lo / 2, Ht, Wo / 2 - t), V(-1, 0, 0), V(0, -1, 0), V(0, 0, -1), { z0: F, z1: C, x0: C, x1: C }, { bite: "z0", shut: "edges", role: "front" }),
    P("back wall", [-L / 2, L / 2, Lz1, -Wo / 2], V(L / 2, t + hb, -Wo / 2 + t), V(-1, 0, 0), V(0, -1, 0), V(0, 0, -1), { z0: F, z1: F, x0: C, x1: C }, { shut: "out", role: "back" }),
    P("lid", [-L / 2, L / 2, Lz0, Lz1], V(L / 2, H + t, -Wo / 2 + wl), V(-1, 0, 0), V(0, 0, -1), V(0, 1, 0), { z0: F, z1: F, x0: F, x1: F }, { lid: true, shut: "out", role: "lid" }),
    P("tuck flap", [-L / 2, L / 2, Lz0 - ft, Lz0], V(L / 2, H + t - ft, Wo / 2 - 3 * t), V(-1, 0, 0), V(0, 1, 0), V(0, 0, 1), { z0: C, z1: F, x0: C, x1: C }, { lid: true, shut: "out", role: "lid" }),
    // guess 4: the side flaps run along the lid between the back wall and the tuck flap, one board short at each end
    P("side flap left", [L / 2, L / 2 + fs, Lz0 + t, Lz1 - t], V(-L / 2 + t, H + t, -Wo / 2 + wl - t), V(0, -1, 0), V(0, 0, -1), V(-1, 0, 0), { x0: F, x1: C, z0: C, z1: C }, { lid: true, shut: "none", role: "lid" }),
    P("side flap right", [-L / 2 - fs, -L / 2, Lz0 + t, Lz1 - t], V(L / 2 - t, H + t - fs, -Wo / 2 + wl - t), V(0, 1, 0), V(0, 0, -1), V(1, 0, 0), { x1: F, x0: C, z0: C, z1: C }, { lid: true, shut: "none", role: "lid" }),
    P("side outer left", [Lo / 2, Lo / 2 + hw, -Wo / 2, Wo / 2 - 2 * t], V(-Lo / 2 + t, t, -Wo / 2), V(0, 1, 0), V(0, 0, 1), V(-1, 0, 0), { x0: F, x1: F, z0: C, z1: C }, { shut: "out", role: "left" }),
    P("side inner left", [Lo / 2 + hw, Lo / 2 + 2 * hw, -Wo / 2, Wo / 2 - 2 * t], V(-Lo / 2 + t, Ht, -Wo / 2), V(0, -1, 0), V(0, 0, 1), V(1, 0, 0), { x0: F, x1: C, z0: C, z1: C }, { shut: "edges", role: "left" }),
    P("side outer right", [-Lo / 2 - hw, -Lo / 2, -Wo / 2, Wo / 2 - 2 * t], V(Lo / 2 - t, t + hw, -Wo / 2), V(0, -1, 0), V(0, 0, 1), V(1, 0, 0), { x1: F, x0: F, z0: C, z1: C }, { shut: "out", role: "right" }),
    P("side inner right", [-Lo / 2 - 2 * hw, -Lo / 2 - hw, -Wo / 2, Wo / 2 - 2 * t], V(Lo / 2 - t, t, -Wo / 2), V(0, 1, 0), V(0, 0, 1), V(-1, 0, 0), { x1: F, x0: C, z0: C, z1: C }, { shut: "edges", role: "right" }),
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
// notch bitten out of its edge at the roll (the spec: a half circle cut down from the middle of the front wall's top edge).
function outlineOf(p, d, printed, grid) {
  const [x0, x1, z0, z1] = p.rect, r = d.r, cells = [], segs = [];
  const bite = p.bite && !printed ? p.bite : null;
  const arc = [];   // x ascending
  for (let i = 0; i <= NOTCH_SIDES / 2; i++) { const f = Math.PI - (i * 2 * Math.PI) / NOTCH_SIDES; arc.push([r * Math.cos(f), r * Math.sin(f)]); }
  const lo = (x, dep) => (bite === "z0" ? z0 + dep : z0), hi = (x, dep) => (bite === "z1" ? z1 - dep : z1);
  const plain = (xa, xb, nx) => cells.push({ xa, xb, loA: z0, hiA: z1, loB: z0, hiB: z1, nx, nz: grid.nz });
  if (bite) {
    plain(x0, -r, Math.max(1, Math.round(grid.nx / 2)));
    for (let i = 0; i < arc.length - 1; i++) {
      const [xa, da] = arc[i], [xb, db] = arc[i + 1];
      cells.push({ xa, xb, loA: lo(xa, da), hiA: hi(xa, da), loB: lo(xb, db), hiB: hi(xb, db), nx: 1, nz: grid.nz });
    }
    plain(r, x1, Math.max(1, Math.round(grid.nx / 2)));
  } else plain(x0, x1, grid.nx);
  // Edges, walked so each faces outward: (Q - P) × up. Straight edges map from the strip's start; the notch's arc runs on along it.
  const seg = (P, Q, kind, n = 1, s0 = 0) => segs.push({ P, Q, kind, n, s0 });
  const arcSegs = (zOf, descending) => {
    const pts = arc.map(([x, dep]) => [x, zOf(dep)]);
    if (descending) pts.reverse();
    let s = 0;
    for (let i = 0; i < pts.length - 1; i++) { seg(pts[i], pts[i + 1], "notch", 1, s); s += Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]); }
  };
  if (bite === "z0") { seg([x1, z0], [r, z0], p.edges.z0, grid.nx); arcSegs((dep) => z0 + dep, true); seg([-r, z0], [x0, z0], p.edges.z0, grid.nx); }
  else seg([x1, z0], [x0, z0], p.edges.z0, grid.nx);
  seg([x0, z0], [x0, z1], p.edges.x0, grid.nz);
  if (bite === "z1") { seg([x0, z1], [-r, z1], p.edges.z1, grid.nx); arcSegs((dep) => z1 - dep, false); seg([r, z1], [x1, z1], p.edges.z1, grid.nx); }
  else seg([x0, z1], [x1, z1], p.edges.z1, grid.nx);
  seg([x1, z1], [x1, z0], p.edges.x1, grid.nz);
  return { cells, segs };
}

// Torn (the spec): the lid torn off along its hinge, leaving a ragged strip on the back wall. guess 13: the strip is 6 to 20 mm
// deep, ragged in 12 steps; its ragged edge shows on the spot kept for broken edges.
function tornStrip(d, lidPiece) {
  const [x0, x1] = lidPiece.rect, z1 = d.Lz1, n = 12, cells = [], segs = [];
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const xs = Array.from({ length: n + 1 }, (_, i) => x0 + ((x1 - x0) * i) / n), deep = xs.map(() => mm(6 + 14 * rnd()));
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
function pieceFaces(p, d, lay, { inside, printed, grid }) {
  const mode = inside ? "all" : p.shut;
  if (mode === "none") return [];
  const g = grid(p), t = d.t;
  const { cells, segs } = p.custom || outlineOf(p, d, printed, g);
  const faces = [], cuts = [], notch = [];
  const P = (x, y, z) => V(x, y, z);
  if (mode !== "edges") for (const c of cells)   // the outside face first: measuring reads the lid's from its first points
    faces.push(quad(P(c.xa, t, c.loA), P(c.xa, t, c.hiA), P(c.xb, t, c.loB), P(c.xb, t, c.hiB), lay.out(c.xa, c.loA), lay.out(c.xa, c.hiA), lay.out(c.xb, c.loB), lay.out(c.xb, c.hiB), c.nz, c.nx));
  if (mode === "all") for (const c of cells)
    faces.push(quad(P(c.xa, 0, c.loA), P(c.xb, 0, c.loB), P(c.xa, 0, c.hiA), P(c.xb, 0, c.hiB), lay.in(c.xa, c.loA), lay.in(c.xb, c.loB), lay.in(c.xa, c.hiA), lay.in(c.xb, c.hiB), c.nx, c.nz));
  for (const sg of segs) {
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

// How finely each piece is split for a damage (recipe Defaults: a sagging face 6 by 6, each edge 6 by 1). guess 12: only the
// faces a damage bends are split: the lid 6 by 6; the walls, for sagging, 6 along and 2 up, since their belly is one curve up.
function gridFor(damage) {
  if (damage === "sagged") return (p) => (p.role === "lid" && p.name === "lid" ? { nx: 6, nz: 6 } : p.role === "left" || p.role === "right" ? { nx: 2, nz: 6 } : p.role === "front" || p.role === "back" ? { nx: 6, nz: 2 } : { nx: 1, nz: 1 });
  if (damage === "flattened") return (p) => (p.name === "lid" ? { nx: 6, nz: 6 } : { nx: 1, nz: 1 });
  return () => ({ nx: 1, nz: 1 });
}

// Damage (shared lists' Damage shapes, recipe step 7, the spec's own words), moving the shut box's points.
function hurt(damage, d, role, isLid, g) {
  const p = g.attributes.position, { t, H, Ht, Lo, Wo, L, W } = d;
  const side = Math.min(L, W);   // guess 18: "its width" is the smaller of the inside length and width
  if (damage === "sagged") {
    // The spec: the lid bows in, never more than half the height. Shared lists: by about 8% of its width; the sides belly out 4%.
    const bow = Math.min(0.08 * side, H / 2), belly = 0.04 * side;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      const ex = Math.max(0, 1 - (2 * x / Lo) ** 2), ez = Math.max(0, 1 - (2 * z / Wo) ** 2);
      const drop = bow * ex * ez * (isLid ? 1 : Math.min(1, y / Ht) ** 3);
      const b = isLid ? 0 : belly * Math.sin(Math.PI * Math.min(1, y / Ht));
      p.setXYZ(i, x + Math.sign(x) * b * ez * Math.abs(2 * x / Lo), y - drop, z + Math.sign(z) * b * ex * Math.abs(2 * z / Wo));
    }
  }
  if (damage === "flattened") {
    // Shared lists: down to about a fifth of the height, about 1.3 times as wide. guess 14: the front and side walls fall outward
    // (a wall fallen flat adds its height on each side, about 1.3 times the length), the back wall and the flaps crumple under the
    // lid, the floor and lid keep their board. The spec's random creases: guess 15, three straight ridges across the lid.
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
  const printed = !damage && detailAt(ladder, step, skip).notch === "printed";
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
  const canvas = sheetCanvas(texSize, (ctx) => paint(ctx, texSize, d, lay, { tint, printed }));
  const normals = sheetCanvas(texSize, (ctx) => paintFolds(ctx, texSize, d, lay));
  const map = new THREE.CanvasTexture(canvas), normalMap = new THREE.CanvasTexture(normals);
  map.colorSpace = THREE.SRGBColorSpace; normalMap.colorSpace = THREE.NoColorSpace; map.anisotropy = normalMap.anisotropy = 4;
  const mat = new THREE.MeshStandardMaterial({ name: r.material, map, normalMap, normalScale: new THREE.Vector2(0.6, 0.6), roughness: 0.9, metalness: 0 });

  const group = new THREE.Group();
  group.name = "pizza box";
  for (const p of list) for (const [name, faces, part] of pieceFaces(p, d, lay, { inside, printed, grid })) {
    const g = geometry(faces, placeOf(p));
    if (damage) hurt(damage, d, p.role, !!p.lid || p.name === "torn strip", g);
    g.computeVertexNormals();
    const m = new THREE.Mesh(g, mat);
    m.name = name; m.userData.partName = part;
    group.add(m);
  }

  // Markers (builder notes, "Naming and markers"): the lid print, printed on the lid's top; the thumb notch once it is printed.
  const lidPiece = pieces.find((p) => p.name === "lid"), front = pieces.find((p) => p.name === "front outer");
  const at = (p, x, z) => V(x, d.t, z).applyMatrix4(placeOf(p)).toArray();
  if (damage !== "torn") group.add(marker("lid print", at(lidPiece, 0, d.Lz0 + 0.5 * d.wl), "body"));
  if (printed) group.add(marker("thumb notch", at(front, 0, front.rect[3] - d.r / 2), "body"));

  // The sizes this model should have: the spec's, the recipe's outside sums when shut, and the printed details' places.
  const sizes = { length: s.length, width: s.width, height: s.height, board: s.board };
  if (open) sizes["lid angle"] = s["lid angle"];
  if (!open && !flat) Object.assign(sizes, { "outside length": s.length + 4 * s.board, "outside width": s.width + 3 * s.board, "outside height": s.height + 2 * s.board });
  // The lid print (the spec): 0.2 to 0.8 of the lid's width, 0.35 to 0.65 of its height from the front edge. guess 5: the lid's
  // own face, its width across the hinge and its "height" front to back, as the lid lies on the sheet.
  const depth = s.width + s.board;
  Object.assign(sizes, { "lid print across": 0.6 * s.length, "lid print from front": 0.35 * depth, "lid print deep": 0.3 * depth });
  if (!printed) sizes["thumb notch width"] = s.height;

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

function paint(ctx, n, d, lay, { tint, printed }) {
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
  const [ua, va] = lay.out(-0.3 * d.L, d.Lz0 + 0.35 * d.wl), [ub, vb] = lay.out(0.3 * d.L, d.Lz0 + 0.65 * d.wl);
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
  // The thumb notch, once a step moves it into the texture: a dark half circle on each face of the front wall. On the sheet the
  // two halves meet at the roll, so it is one round spot there (recipe step 5 prints holes dark on both faces).
  if (printed) {
    const [u, v] = lay.out(0, d.Wo / 2 + d.hw);
    ctx.fillStyle = NOTCH; ctx.beginPath(); ctx.arc(u * n, v * n, d.r * lay.sc * n, 0, 2 * Math.PI); ctx.fill();
  }
}

// The normal map: flat, with a shallow groove along every fold line of the sheet (recipe step 5).
function paintFolds(ctx, n, d, lay) {
  ctx.fillStyle = "rgb(128,128,255)"; ctx.fillRect(0, 0, n, n);
  const g = Math.max(1, (2 * n) / 1024), tilt = 0.5, zz = Math.sqrt(1 - tilt * tilt);
  const color = (x, y) => `rgb(${Math.round((x + 1) * 127.5)},${Math.round((y + 1) * 127.5)},${Math.round((zz + 1) * 127.5)})`;
  const { t, L, Lo, Wo, hw, Lz0, Lz1 } = d;
  const across = [[Wo / 2, -Lo / 2, Lo / 2], [Wo / 2 + hw, -Lo / 2, Lo / 2], [-Wo / 2, -L / 2, L / 2], [Lz1, -L / 2, L / 2], [Lz0, -L / 2, L / 2]];   // z, x from, x to
  const along = [[Lo / 2, -Wo / 2, Wo / 2 - 2 * t], [-Lo / 2, -Wo / 2, Wo / 2 - 2 * t], [Lo / 2 + hw, -Wo / 2, Wo / 2 - 2 * t], [-Lo / 2 - hw, -Wo / 2, Wo / 2 - 2 * t], [L / 2, Lz0 + t, Lz1 - t], [-L / 2, Lz0 + t, Lz1 - t]];   // x, z from, z to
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

// Measures the sizes back from the mesh, and the lid print from the texture.
export function measure(model) {
  const { group, state } = model, out = {};
  if (model.flat) {
    const all = extent(group, () => true), board = all.span("y");
    out.length = { value: extent(group, (n) => n === "lid").span("x"), part: "the lid, across" };
    out.width = { value: extent(group, (n) => n === "floor").span("z") - 3 * board, part: "the floor less three boards (recipe step 1)" };
    out.height = { value: extent(group, (n) => n.startsWith("back wall")).span("z"), part: "the back wall, on the sheet" };
    out.board = { value: board, part: "the sheet's thickness" };
    out["flat sheet"] = { value: 0, part: `${all.span("x").toFixed(1)} × ${all.span("z").toFixed(1)} × ${board.toFixed(1)} mm` };
  } else {
    const si = extent(group, (n) => n.startsWith("side inner")).P;
    out.length = { value: (Math.min(...si.filter((q) => q.x > 0).map((q) => q.x)) - Math.max(...si.filter((q) => q.x < 0).map((q) => q.x))) * 1000, part: "inside, between the side walls" };
    out.width = { value: (extent(group, (n) => n.startsWith("front inner")).min.z - extent(group, (n) => n.startsWith("back wall")).max.z) * 1000, part: "inside, back wall to front wall" };
    out.height = model.open
      ? { value: extent(group, (n) => n.startsWith("back wall")).span("y"), part: "inside, the back wall's height" }
      : { value: (extent(group, (n) => n === "lid").min.y - extent(group, (n) => n === "floor").max.y) * 1000, part: "inside, floor to lid" };
    out.board = { value: extent(group, (n) => n === "floor").span("y"), part: "the floor" };
    if (!model.open) {
      const all = extent(group, () => true);
      out["outside length"] = { value: all.span("x") }; out["outside width"] = { value: all.span("z") }; out["outside height"] = { value: all.span("y") };
    } else {
      // the lid's angle from shut, from its outside face's first triangle
      const g = group.getObjectByName("lid").geometry.attributes.position, q = [0, 1, 3].map((i) => V(g.getX(i), g.getY(i), g.getZ(i)));
      const nrm = q[1].clone().sub(q[0]).cross(q[2].clone().sub(q[0])).normalize();
      out["lid angle"] = { value: (Math.atan2(-nrm.z, nrm.y) * 180) / Math.PI, part: "the lid, degrees from shut" };
    }
  }
  const lp = lidPrint(model);
  if (lp) {
    out["lid print across"] = { value: lp.across, part: "from the texture, across the lid" };
    out["lid print from front"] = { value: lp.fromFront, part: "from the texture, the lid's front edge to the band" };
    out["lid print deep"] = { value: lp.deep, part: "from the texture, front to back" };
  }
  const notch = extent(group, (n) => n.endsWith(" notch"));
  if (notch.P.length) out["thumb notch width"] = { value: notch.span("x"), part: "the notch's cut edge, across" };   // last, so a step without it keeps the rows in line
  return out;
}

// Sizes that can't fit together, for the range test. guess 16: the clashes this layout could have.
export function fits(spec, sizes) {
  const { sizes: s } = resolve(spec.facts, null, sizes);
  const problems = [];
  if (s.height > s.length + 4 * s.board) problems.push("the thumb notch is wider than the front wall");
  if (0.8 * s.height < s.height / 2 - s.board) problems.push("the tuck flap doesn't reach below the thumb notch, so the box shows inside");
  if (0.6 * s.height > s.height) problems.push("the side flaps reach the floor");
  if (0.3 * (s.width + s.board) < 25) problems.push("the lid print band is under 25 mm deep, too small for letters that read at 2 m");
  return problems;
}

// Named parts: the box is one folded sheet, so every panel and flap is the body. Cut edges are the corrugated edges; the notch's
// edge is the thumb notch. The lid print, and the notch once printed, are markers.
const PART_OF = (name, o) => (o.userData.marker ? name : o.userData.partName ?? "body");

export function build(spec, options = {}) {
  const model = buildModel(spec, options);
  nameParts(model.group, PART_OF);
  return model;
}
