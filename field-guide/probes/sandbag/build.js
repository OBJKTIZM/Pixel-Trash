// Probe: sandbag. Builds every variant, state and damage from spec.json, and measures them back.
// Built only from the spec, the shared lists and the map's rules. Each "guess N" is explained in report.md.
import { THREE, mm, resolve, finish, points, canvasTexture, nameParts, detailAt } from "../tools/probe.js";

export const damages = ["torn", "shot", "melted"];

// Triangle steps, in the shared lists' order. Rule 1 has nothing to take: the tie cord and the seam are printed already, and the
// neck is a must-have. Rules 3, 4 and 5 have no small round parts, insides or rounded edges to work on. Going up, rule 6 has
// nothing to give: the bag is built at the class's top count, 16. The empty sack is a rumpled flat sheet with no rings, so no
// step changes it.
export const ladder = {
  down: [
    { rule: 2, what: "the body drops the ring in the middle of its straight long side, and the neck the rings between its root, pinch and frill", set: { fewerRings: true } },
    { rule: 6, what: "the bag goes from 16 sides round to the class's lowest count, 12", set: { sides: 12 } },
  ],
  up: [
    { rule: 2, what: "the closed end's round and the gather to the neck get a ring between each pair, on the curve through them", set: { moreRings: true } },
  ],
};

const FULL = 16;          // guess 1: round the girth, the top of medium's "12 to 16". Even steps put corners at the front, top, back and bottom
const RUN = [0.01, 0.87];  // guess 18: the texture. The bag as made: its top face on the top half, its bottom face below, closed end left, mouth right
const TOP = [0.52, 0.985], BOT = [0.035, 0.50];
export const SPOTS = {     // guess 18: a strip down the right for everything else, with gaps
  ends: [0.89, 0.80, 0.99, 0.985],     // mouth and closed-end caps
  broken: [0.89, 0.55, 0.99, 0.76],    // the map's kept spot for broken edges
  sand: [0.89, 0.28, 0.99, 0.50],      // the sand spill
};

// guess 2: the lumps. Laid and tamped is the filled sizes. The spec only says what each is for, so:
// loosen (just filled and dropped) is rounder, a fifth taller and a little narrower.
// Slump (half full) is lower and wider, with the sand run to the closed end. Set hard keeps the shape.
const LUMPS = {
  "laid and tamped": { h: () => 1, w: () => 1, top: 2.8, bottom: 4.5 },
  loosen: { h: () => 1.2, w: () => 0.95, top: 2.1, bottom: 3.5 },
  slump: { h: (t) => (t < 0.45 ? 0.85 : 0.85 - 0.45 * Math.min(1, (t - 0.45) / 0.3)), w: () => 1.1, top: 2.5, bottom: 5 },
  "set hard with cement": { h: () => 1, w: () => 1, top: 2.8, bottom: 4.5 },
};

// guess 3: the pillow's outline, as rings along the length: [place 0 at the closed end to 1 at the neck, width share, bottom, top as shares of the height].
// The closed end is a nearly full-width low edge (square, seamed); the other end gathers to meet the neck.
const BODY = [[0, 0.9, 0.3, 0.44], [0.035, 0.97, 0.07, 0.72], [0.11, 1, 0, 0.92], [0.3, 1, 0, 1], [0.52, 0.99, 0, 0.98], [0.72, 0.98, 0, 0.96], [0.87, 0.89, 0, 0.84], [0.95, 0.66, 0.02, 0.66], [1, 0.4, 0.03, 0.46]];
// guess 4: the neck, as shares of the neck length: it drops to the ground, pinches to 0.15 of the body's width at its middle and flares into a flat frill.
const NECK = [[0, 0.4, 0.03, 0.46], [0.22, 0.24, 0.01, 0.34], [0.4, 0.15, 0, 0.25], [0.58, 0.15, 0, 0.24], [0.76, 0.27, 0, 0.17], [1, 0.4, 0, 0.07]];
// guess 5: folded under, the end flattens into a low edge instead of gathering, and the flap runs back under the bag
const FOLDED_END = [[0.87, 0.96, 0, 0.8], [0.95, 0.93, 0, 0.5], [1, 0.9, 0, 0.14]];

const rnd = (i) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const lerp = (a, b, t) => a + (b - a) * t;

function buildModel(spec, { variant, state = "filled", damage = null, sizes: picks = {}, picks: chosen = {}, switches: flipped = {}, lump: ownLump = "laid and tamped", closure: ownClosure = "tied with its cord", spill = true, step = 0 }) {
  const facts = spec.facts;
  const detail = damage ? {} : detailAt(ladder, step);   // a damaged bag is built as it is
  const SIDES = detail.sides ?? FULL;
  const { sizes: s, material, switches, picks: words } = resolve(facts, variant, picks, { picks: chosen, switches: flipped });
  const lump = words.lump ?? ownLump, closure = words.closure ?? ownClosure;   // picks given win over this probe's defaults
  const named = [];   // nothing here needs a variant's name: the two differ by flat length and material only
  const cls = spec.classes[variant]?.class ?? "medium";
  const cloth = [].concat(material)[0];
  const melts = cloth !== "fabric";   // the shared lists: woven plastic melts, fabric only burns
  const empty = state === "empty";
  const hurt = damage === "melted" && !melts ? null : damage;   // guess 15: a bag that can't melt is left whole
  const folded = closure === "folded under the bag";
  const LU = LUMPS[lump];

  const L = mm(s["filled length"]), W = mm(s["filled width"]), H = mm(s["filled height"]), N = mm(s.neck);
  const FL = mm(s["flat length"]), FW = mm(s["flat width"]);
  const off = empty || folded ? 0 : -N / 2;   // guess 6: the pivot centers the whole model, neck included
  // guess 21: the neck comes out of the right-hand end (+X), so the hero angle shows it, and a long side faces +Z
  const uAt = (t) => lerp(RUN[0], RUN[1], t);
  const uX = (x) => uAt((x + L / 2) / (L + N));   // filled: the closed end to the mouth, straight along the length

  // One ring station's point at angle step j (0 = front +Z, SIDES/4 = top).
  const section = (st, j, neck) => {
    const [t, ws, y0s, y1s] = st;
    const x = neck ? L / 2 + t * N : -L / 2 + t * L;
    const th = (j / SIDES) * Math.PI * 2, c = Math.cos(th), si = Math.sin(th);
    const hs = LU.h(neck ? 1 : t), wsc = LU.w(neck ? 1 : t);
    const y0 = y0s * H * hs, y1 = y1s * H * hs, mid = lerp(y0, y1, 0.42);   // guess 3: widest a little under half way up, so it sags
    const n = si >= 0 ? LU.top : LU.bottom;                                 // guess 3: squarer underneath than on top
    const z = (ws * wsc * W / 2) * Math.sign(c) * Math.abs(c) ** (2 / n);
    const y = mid + (si >= 0 ? y1 - mid : mid - y0) * Math.sign(si) * Math.abs(si) ** (2 / n);
    return [x + off, Math.abs(y) < 1e-9 ? 0 : y, z];
  };
  const vOf = (j, half) => { const t = (half === 0 ? j : j - SIDES / 2) / (SIDES / 2); const r = half === 0 ? TOP : BOT; return lerp(r[0], r[1], t); };

  // A loft through stations, as two strips (top face, bottom face of the flat bag). `skip` leaves cells out for a split.
  const loft = (stations, neck, uOf, skip = () => false) => [0, 1].map((half) => {
    const m = mesh();
    for (let i = 0; i < stations.length - 1; i++) for (let k = 0; k < SIDES / 2; k++) {
      const j = k + (half * SIDES) / 2;
      if (skip(i, j)) continue;
      const q = [[i, j], [i, j + 1], [i + 1, j], [i + 1, j + 1]].map(([a, b]) => m.v(section(stations[a], b, neck), [uOf(stations[a][0]), vOf(b, half)]));
      m.tri(q[0], q[2], q[1]); m.tri(q[1], q[2], q[3]);
    }
    const g = m.geo(); g.userData.smooth = "cloth"; return g;
  });
  // Closes a ring with a fan, on the ends spot: its dark half for a mouth, its bag-colored half for cloth.
  const cap = (st, neck, facing, mouth = facing > 0) => {
    const m = mesh(), pts = Array.from({ length: SIDES }, (_, j) => section(st, j, neck));
    const zs = pts.map((p) => p[2]), ys = pts.map((p) => p[1]), [u0, v0, u1, v1] = SPOTS.ends;
    const sub = mouth ? [v0, lerp(v0, v1, 0.48)] : [lerp(v0, v1, 0.52), v1];
    // step guess: with fewer sides, the end's print is drawn a little smaller round its middle, so the fewer corners use no texel it didn't
    const k = SIDES < FULL ? 0.95 : 1, inward = (a) => 0.5 + (a - 0.5) * k;
    const id = pts.map((p) => m.v(p, [lerp(u0, u1, inward((p[2] - Math.min(...zs)) / (Math.max(...zs) - Math.min(...zs)))), lerp(sub[0], sub[1], inward((p[1] - Math.min(...ys)) / (Math.max(...ys) - Math.min(...ys) || 1)))]));
    for (let k = 1; k < SIDES - 1; k++) facing < 0 ? m.tri(id[0], id[k], id[k + 1]) : m.tri(id[0], id[k + 1], id[k]);
    return m.geo();
  };

  const parts = {};
  if (empty) parts.body = emptySack(FL, FW);
  else {
    let stations = folded ? [...BODY.slice(0, 6), ...FOLDED_END] : BODY;
    // step guess: the ring at 0.52 only smooths the long side, which is nearly straight from 0.3 to 0.72
    if (detail.fewerRings) stations = stations.filter((st) => st[0] !== 0.52);
    // step guess: rings go in at the closed end (to 0.11) and from 0.72 on, clear of the tallest and widest rings, so no size grows
    if (detail.moreRings) stations = finer(stations, (a, b) => b[0] <= 0.11 || a[0] >= 0.72);
    const bodyU = (t) => uX(-L / 2 + t * L), neckU = (t) => uX(L / 2 + t * N);
    // guess 12: torn is a split lengthwise on the upper front, from the third ring to the seventh, two cells of the girth wide
    const split = hurt === "torn" ? { i0: 2, i1: 6, j0: 1, j1: 3 } : null;
    const skip = split ? (i, j) => i >= split.i0 && i < split.i1 && j >= split.j0 && j < split.j1 : undefined;
    parts.body = [...loft(stations, false, bodyU, skip), cap(stations[0], false, -1)];
    if (split) { const t = tear(stations, split, section, bodyU, vOf); parts.body.push(t.teeth); parts.body.push(t.gap); }
    // step guess: the neck keeps its root, its pinch (the tie cord is printed on it) and its frill
    const neckRings = detail.fewerRings ? NECK.filter((st) => st[0] !== 0.22 && st[0] !== 0.76) : NECK;
    if (!folded) parts.neck = [...loft(neckRings, true, neckU), cap(neckRings.at(-1), true, 1)];
    else {   // guess 5: the flap lies flat under the bag, facing down, and keeps the neck's place on the texture
      parts.body.push(cap(stations.at(-1), false, 1, false));
      parts.neck = [0, 1].map((half) => {
        const m = mesh(), r = half === 0 ? TOP : BOT, z0 = (half === 0 ? 1 : 0) * W * 0.4, z1 = z0 - W * 0.4;
        const q = [[L / 2, z0, 0, r[0]], [L / 2, z1, 0, r[1]], [L / 2 - N, z0, 1, r[0]], [L / 2 - N, z1, 1, r[1]]].map(([x, z, t, v]) => m.v([x, 0, z], [neckU(t), v]));
        m.tri(q[0], q[2], q[1]); m.tri(q[1], q[2], q[3]);
        return m.geo();
      });
    }
    if (hurt === "shot") shotDents(parts, { off, L, W, H });
    if (hurt === "melted") melt(parts, { off, H });
    // guess 13: the sand spill is a separate low heap in front of the bag, against its side, about 190 by 125 mm
    if (spill && (hurt === "torn" || hurt === "shot") && switches.includes("sand spill") && lump !== "set hard with cement")
      parts["sand spill"] = [heap([off - L * 0.02, W * 0.56], W * 0.3, H * 0.3)];
  }

  const texSize = spec.shared.classTable[cls].texture;
  const uCord = [uAt((L + N * 0.42) / (L + N)), uAt((L + N * 0.55) / (L + N))];
  const holes = hurt === "shot" ? [[0.2, 0.5], [0.37, 0.7], [0.45, 0.36]] : null;   // guess 14: three holes on the upper front, [u, share of the top half]
  const opts = { cloth, lump, empty, hurt, holes, uCord };
  const { texture, canvas } = canvasTexture(texSize, (ctx, n) => paint(ctx, n, opts));
  const normal = normalMap(texSize, opts);
  // guess 17: one material, with a color map and a normal map as the one texture set
  const mat = new THREE.MeshStandardMaterial({ map: texture, normalMap: normal, normalScale: new THREE.Vector2(0.8, 0.8), roughness: hurt === "melted" ? 0.6 : 0.92, metalness: 0, name: cloth });

  const group = new THREE.Group();
  group.name = "sandbag";
  for (const [name, geos] of Object.entries(parts)) {
    finish(geos);
    const m = new THREE.Mesh(merge(geos), mat); m.name = name; group.add(m);
  }
  const frontX = empty ? 0.5 : (-off + L / 2) / (L + N);
  return { group, canvas, texSize, named, sides: SIDES, material: cloth, sizes: s, frontUV: [uAt(frontX), vOf(1.4, 0)], frontMesh: "body", state, lump, closure, hurt };
}

// ---------- Shapes ----------

// Going up: a station between each pair that `where` picks, on the curve through their neighbours (Catmull-Rom).
function finer(list, where) {
  const out = [];
  list.forEach((st, i) => {
    out.push(st);
    if (i === list.length - 1 || !where(st, list[i + 1])) return;
    const p0 = list[i - 1] ?? st, p2 = list[i + 1], p3 = list[i + 2] ?? p2;
    out.push(st.map((v, k) => (k === 0 ? (v + p2[0]) / 2 : (-p0[k] + 9 * v + 9 * p2[k] - p3[k]) / 16)));
  });
  return out;
}

function mesh() {
  const pos = [], uv = [], idx = [];
  return {
    v(p, t) { pos.push(...p); uv.push(...t); return pos.length / 3 - 1; },
    tri(a, b, c) { idx.push(a, b, c); },
    geo() {
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
      g.setIndex(idx);
      return g;
    },
  };
}

function merge(geos) {
  const pos = [], nor = [], uv = [], idx = [];
  for (const g of geos) {
    const base = pos.length / 3;
    pos.push(...g.attributes.position.array); nor.push(...g.attributes.normal.array); uv.push(...g.attributes.uv.array);
    idx.push(...g.index.array.map((i) => i + base));
  }
  const m = new THREE.BufferGeometry();
  m.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  m.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  m.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  m.setIndex(idx);
  return m;
}

// guess 10: the empty sack is the flat bag, its outline kept at the flat sizes, rumpled up to 45 mm. guess 11: its mouth end gapes 14 mm.
function emptySack(FL, FW) {
  const nx = 16, nz = 8, out = [];
  const high = (i, k) => {
    if (i === 0 || k === 0 || k === nz) return 0;
    if (i === nx) return k === 0 || k === nz ? 0 : mm(14) * Math.sin((Math.PI * k) / nz);
    const x = i / nx, z = k / nz;
    const ridge = Math.abs(Math.sin(x * 11 + z * 4)) * 0.55 + Math.abs(Math.sin(x * 4 - z * 9 + 1)) * 0.3 + rnd(i * 31 + k) * 0.35;
    return mm(5) + mm(40) * Math.min(1, ridge * 0.8) * Math.min(1, 3 * Math.min(z, 1 - z));
  };
  const at = (i, k) => [(i / nx - 0.5) * FL, 0, (0.5 - k / nz) * FW];
  for (const half of [0, 1]) {
    const m = mesh(), id = [];
    for (let i = 0; i <= nx; i++) for (let k = 0; k <= nz; k++) {
      const p = at(i, k); if (half === 0) p[1] = high(i, k);
      const r = half === 0 ? TOP : BOT;
      id.push(m.v(p, [lerp(RUN[0], RUN[1], i / nx), lerp(r[0], r[1], half === 0 ? k / nz : 1 - k / nz)]));
    }
    const q = (i, k) => id[i * (nz + 1) + k];
    for (let i = 0; i < nx; i++) for (let k = 0; k < nz; k++) {
      if (half === 0) { m.tri(q(i, k), q(i + 1, k), q(i, k + 1)); m.tri(q(i, k + 1), q(i + 1, k), q(i + 1, k + 1)); }
      else { m.tri(q(i, k), q(i, k + 1), q(i + 1, k)); m.tri(q(i, k + 1), q(i + 1, k + 1), q(i + 1, k)); }
    }
    const g = m.geo(); g.userData.smooth = half === 0 ? "top" : "under"; out.push(g);
  }
  const m = mesh(), [u0, v0, u1, v1] = SPOTS.ends;   // the dark inside, seen at the mouth
  for (let k = 0; k <= nz; k++) { const p = at(nx, k); m.v([p[0] - mm(1), 0, p[2]], [lerp(u0, u1, k / nz), v0]); m.v([p[0] - mm(1), high(nx, k), p[2]], [lerp(u0, u1, k / nz), lerp(v0, v1, 0.48)]); }
  for (let k = 0; k < nz; k++) { const a = 2 * k; m.tri(a, a + 2, a + 1); m.tri(a + 1, a + 2, a + 3); }
  out.push(m.geo());
  return out;
}

// guess 12: the split's edges are ragged teeth of cloth; between them a dark hollow, on the broken-edge spot, up to 45 mm deep
function tear(stations, { i0, i1, j0, j1 }, section, uOf, vOf) {
  const teeth = mesh(), gap = mesh(), mid = (j0 + j1) / 2, steps = 3, rows = [];
  const [u0, v0, u1, v1] = SPOTS.broken;
  const total = (i1 - i0) * steps;
  for (let n = 0; n <= total; n++) {
    const i = Math.min(i1 - 1, i0 + Math.floor(n / steps)), f = (n - (i - i0) * steps) / steps;
    const point = (j) => { const a = section(stations[i], j, false), b = section(stations[i + 1], j, false); return a.map((v, k) => lerp(v, b[k], f)); };
    const u = lerp(uOf(stations[i][0]), uOf(stations[i + 1][0]), f);
    const open = Math.sin((Math.PI * n) / total);                       // 0 at both ends of the split
    const A = point(j0), M = point(mid), B = point(j1);
    const rag = (seed) => 1 - open * (n % 2 ? 0.75 : 0.3) - open * 0.2 * rnd(n * 7 + seed);   // how far each tooth reaches from its edge toward the middle
    const ta = rag(1), tb = rag(2);
    const QA = A.map((v, k) => lerp(v, M[k], ta)), QB = B.map((v, k) => lerp(v, M[k], tb));
    const deep = M.slice(); deep[1] -= mm(45) * open * 0.7; deep[2] -= mm(45) * open * 0.7;
    const ua = vOf(j0, 0), um = vOf(mid, 0), ub = vOf(j1, 0);
    rows.push({
      t: [teeth.v(A, [u, ua]), teeth.v(QA, [u, lerp(ua, um, ta)]), teeth.v(QB, [u, lerp(ub, um, tb)]), teeth.v(B, [u, ub])],
      g: [gap.v(QA, [lerp(u0, u1, n / total), v0]), gap.v(deep, [lerp(u0, u1, n / total), (v0 + v1) / 2]), gap.v(QB, [lerp(u0, u1, n / total), v1])],
    });
  }
  for (let n = 0; n < total; n++) {
    const p = rows[n], q = rows[n + 1];
    const quad = (m, a, b, c, d) => { m.tri(a, c, b); m.tri(b, c, d); };
    quad(teeth, p.t[0], p.t[1], q.t[0], q.t[1]); quad(teeth, p.t[2], p.t[3], q.t[2], q.t[3]);
    quad(gap, p.g[0], p.g[1], q.g[0], q.g[1]); quad(gap, p.g[1], p.g[2], q.g[1], q.g[2]);
  }
  const t = teeth.geo(); t.userData.smooth = "cloth";
  return { teeth: t, gap: gap.geo() };
}

// guess 13: the heap: a low, uneven cone of 12 sides, one ring half way
function heap([cx, cz], r, h) {
  const m = mesh(), n = 12, [u0, v0, u1, v1] = SPOTS.sand, cu = (u0 + u1) / 2, cv = (v0 + v1) / 2;
  const ring = (rs, hs, jit) => Array.from({ length: n }, (_, k) => {
    const a = (k / n) * Math.PI * 2, rr = rs * (1 + (rnd(k + jit) - 0.5) * 0.35);
    return m.v([cx + Math.cos(a) * r * rr * 1.25, hs * h * (1 + (rnd(k + jit + 40) - 0.5) * 0.3), cz + Math.sin(a) * r * rr * 0.85],
      [cu + Math.cos(a) * rr * 0.4 * (u1 - u0), cv + Math.sin(a) * rr * 0.4 * (v1 - v0)]);
  });
  const outer = ring(1, 0, 3), inner = ring(0.5, 0.68, 11), top = m.v([cx, h, cz], [cu, cv]);
  for (let k = 0; k < n; k++) {
    const l = (k + 1) % n;
    m.tri(outer[k], inner[k], outer[l]); m.tri(outer[l], inner[k], inner[l]); m.tri(inner[k], top, inner[l]);
  }
  return m.geo();
}

// guess 14: shot also lets the top settle a little, a tenth of the height around the holes
function shotDents(parts, { off, L, W, H }) {
  for (const g of parts.body) {
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i) - off, y = p.getY(i), z = p.getZ(i);
      const d = Math.hypot((x + L * 0.1) / (L * 0.35), (z - W * 0.2) / (W * 0.5));
      if (y > H * 0.4 && d < 1) p.setY(i, y - H * 0.1 * (1 - d));
    }
  }
}

// guess 15: melted sags the top unevenly (to between about half and 0.85 of its height) and spreads the base a little
function melt(parts, { off, H }) {
  for (const geos of Object.values(parts)) for (const g of geos) {
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i) - off, y = p.getY(i), z = p.getZ(i);
      const wave = 0.65 + 0.2 * Math.sin(x * 38 + z * 21) * Math.sin(x * 17 - z * 45 + 2);
      p.setY(i, y * lerp(0.9, wave, Math.min(1, y / (H * 0.7))));
      p.setZ(i, z * (1 + 0.12 * (1 - Math.min(1, y / H))));
    }
  }
}

// ---------- Texture ----------

const MMPX = 1.34;   // texture pixels per mm on the flat bag at 1024
const PITCH = 9;     // guess 8: "coarse woven" drawn as threads 9 mm apart, so it shows at all
const TINTS = {      // guess 16: tints. White is the first woven color named; the cord tints aren't given
  "woven plastic": { bag: "#bdb9aa", cord: "#2f5d4a", thread: "rgba(80,76,60,0.32)" },
  fabric: { bag: "#8a6a44", cord: "#d1bd8c", thread: "rgba(45,28,10,0.30)" },
};

function halves(n) { return [TOP, BOT].map(([v0, v1]) => ({ x: RUN[0] * n, y: v0 * n, w: (RUN[1] - RUN[0]) * n, h: (v1 - v0) * n })); }

function paint(ctx, n, { cloth, lump, empty, hurt, holes, uCord }) {
  const k = n / 1024, tint = TINTS[cloth] ?? TINTS.fabric;
  const rect = ([u0, v0, u1, v1], color) => { ctx.fillStyle = color; ctx.fillRect(u0 * n, v0 * n, (u1 - u0) * n, (v1 - v0) * n); };
  ctx.fillStyle = tint.bag; ctx.fillRect(0, 0, n, n);
  for (const r of halves(n)) {
    ctx.save(); ctx.beginPath(); ctx.rect(r.x, r.y, r.w, r.h); ctx.clip();
    ctx.fillStyle = tint.thread;
    const p = PITCH * MMPX * k;
    for (let x = r.x; x < r.x + r.w; x += p) ctx.fillRect(x, r.y, p * 0.22, r.h);
    for (let y = r.y; y < r.y + r.h; y += p) ctx.fillRect(r.x, y, r.w, p * 0.22);
    for (let i = 0; i < 90; i++) {   // soft dirt, so the faces aren't flat color
      const x = r.x + rnd(i) * r.w, y = r.y + rnd(i + 500) * r.h, rad = (15 + rnd(i + 900) * 55) * k;
      const g = ctx.createRadialGradient(x, y, 0, x, y, rad); g.addColorStop(0, "rgba(90,70,45,0.10)"); g.addColorStop(1, "rgba(90,70,45,0)");
      ctx.fillStyle = g; ctx.fillRect(x - rad, y - rad, 2 * rad, 2 * rad);
    }
    // guess 7: the seam: a darker fold 14 mm wide across the closed end, with a stitch line
    const sx = r.x + r.w * 0.012;
    ctx.fillStyle = "rgba(40,28,15,0.35)"; ctx.fillRect(sx, r.y, 20 * k, r.h);
    ctx.fillStyle = tint.cord;
    for (let y = r.y + 3 * k; y < r.y + r.h; y += 19 * k) ctx.fillRect(sx + 6 * k, y, 7 * k, 12 * k);
    // guess 9: the cord: two turns round the pinch, and two loose ends lying toward the closed end. Printed: it is under 6 mm thick
    if (!empty) {
      const a = uCord[0] * n, b = uCord[1] * n, w = (b - a) * 0.4;
      ctx.fillStyle = tint.cord; ctx.fillRect(a, r.y, w, r.h); ctx.fillRect(b - w, r.y, w, r.h);
    }
    ctx.restore();
  }
  const top = halves(n)[0];
  ctx.strokeStyle = tint.cord; ctx.lineWidth = 9 * k; ctx.lineCap = "round";
  const knotX = empty ? top.x + top.w * 0.9 : uCord[0] * n, knotY = top.y + top.h * (empty ? 0.3 : 0.5);
  for (const [dx, dy] of [[-85, 70], [-100, -45]]) { ctx.beginPath(); ctx.moveTo(knotX, knotY); ctx.quadraticCurveTo(knotX + dx * 0.3 * k, knotY + dy * k, knotX + dx * k, knotY + dy * 0.8 * k); ctx.stroke(); }
  if (empty) { ctx.beginPath(); ctx.moveTo(knotX, knotY); ctx.quadraticCurveTo(knotX + 80 * k, knotY + 120 * k, knotX - 10 * k, knotY + 190 * k); ctx.stroke(); }

  if (lump === "set hard with cement") {   // guess 19: stone patches where the bag has rotted away, the weave pressed into them
    for (const r of halves(n)) for (let i = 0; i < 9; i++) {
      const cx = r.x + r.w * (0.08 + rnd(i * 3 + 7) * 0.62), cy = r.y + r.h * (0.1 + rnd(i * 5 + 2) * 0.8), rad = (30 + rnd(i + 21) * 70) * k;
      ctx.save(); ctx.beginPath();
      for (let j = 0; j < 14; j++) { const a = (j / 14) * Math.PI * 2, q = rad * (0.6 + rnd(i * 20 + j) * 0.7); j ? ctx.lineTo(cx + Math.cos(a) * q * 1.4, cy + Math.sin(a) * q) : ctx.moveTo(cx + Math.cos(a) * q * 1.4, cy + Math.sin(a) * q); }
      ctx.closePath(); ctx.fillStyle = "#8d8b84"; ctx.fill(); ctx.clip();
      ctx.fillStyle = "rgba(50,48,42,0.22)"; const p = PITCH * MMPX * k;
      for (let x = r.x; x < r.x + r.w; x += p) ctx.fillRect(x, r.y, p * 0.2, r.h);
      for (let y = r.y; y < r.y + r.h; y += p) ctx.fillRect(r.x, y, r.w, p * 0.2);
      ctx.restore();
    }
  }
  if (holes) for (const [u, t] of holes) {   // guess 14: a 14 mm hole with a frayed ring, sand showing under it
    const x = u * n, y = top.y + top.h * t;
    ctx.fillStyle = "#b99a68"; ctx.beginPath(); ctx.ellipse(x, y - 22 * k, 12 * k, 24 * k, 0, 0, 7); ctx.fill();
    ctx.fillStyle = "rgba(60,40,20,0.7)"; ctx.beginPath(); ctx.arc(x, y, 16 * k, 0, 7); ctx.fill();
    ctx.fillStyle = "#120e0a"; ctx.beginPath(); ctx.arc(x, y, 10 * k, 0, 7); ctx.fill();
  }
  if (hurt === "melted") for (const r of halves(n)) for (let i = 0; i < 26; i++) {   // guess 15: holes with beaded rims, browned round them
    const x = r.x + r.w * rnd(i * 9 + 1), y = r.y + r.h * rnd(i * 11 + 4), rad = (7 + rnd(i + 70) * 24) * k;
    ctx.fillStyle = "rgba(85,55,25,0.45)"; ctx.beginPath(); ctx.ellipse(x, y, rad * 2.1, rad * 1.5, rnd(i) * 3, 0, 7); ctx.fill();
    ctx.fillStyle = "#b3a789"; ctx.beginPath(); ctx.ellipse(x, y, rad * 1.15, rad * 0.88, rnd(i) * 3, 0, 7); ctx.fill();
    ctx.fillStyle = "#1d160f"; ctx.beginPath(); ctx.ellipse(x, y, rad * 0.9, rad * 0.65, rnd(i) * 3, 0, 7); ctx.fill();
  }

  rect(SPOTS.ends, tint.bag);
  rect([SPOTS.ends[0], SPOTS.ends[1], SPOTS.ends[2], SPOTS.ends[1] + (SPOTS.ends[3] - SPOTS.ends[1]) * 0.48], "#3b2f20");   // the mouth, dark inside
  rect(SPOTS.broken, "#221a12");
  const [bu0, bv0, bu1, bv1] = SPOTS.broken;
  ctx.fillStyle = tint.bag;
  for (let u = bu0; u < bu1; u += 0.008) { const h = (0.012 + rnd(u * 1000) * 0.035) * n; ctx.fillRect(u * n, bv0 * n, 3 * k, h); ctx.fillRect(u * n, bv1 * n - h * 0.8, 3 * k, h * 0.8); }   // loose threads
  rect(SPOTS.sand, "#a98b5c");   // guess 16: sand's color isn't a tint in the spec
  for (let i = 0; i < 1400; i++) { ctx.fillStyle = rnd(i + 3) > 0.5 ? "#c4a874" : "#7d6540"; ctx.fillRect((SPOTS.sand[0] + rnd(i) * 0.098) * n, (SPOTS.sand[1] + rnd(i + 2000) * 0.215) * n, 3 * k, 3 * k); }
}

// The normal map: the weave, creases running out from the neck, and wrinkles low on the sides.
function normalMap(n, { empty, lump }) {
  const h = document.createElement("canvas"); h.width = h.height = n;
  const ctx = h.getContext("2d"); ctx.translate(0, n); ctx.scale(1, -1);
  const k = n / 1024;
  ctx.fillStyle = "#808080"; ctx.fillRect(0, 0, n, n);
  for (const r of halves(n)) {
    ctx.save(); ctx.beginPath(); ctx.rect(r.x, r.y, r.w, r.h); ctx.clip();
    const p = PITCH * MMPX * k;
    for (let i = 0, x = r.x; x < r.x + r.w; x += p / 2, i++) for (let j = 0, y = r.y; y < r.y + r.h; y += p / 2, j++) { ctx.fillStyle = (i + j) % 2 ? "rgba(255,255,255,0.35)" : "rgba(0,0,0,0.3)"; ctx.fillRect(x, y, p / 2, p / 2); }
    ctx.filter = "blur(5px)"; ctx.lineCap = "round";
    const line = (a, b, c, d, w, light) => { ctx.lineWidth = w * k; ctx.strokeStyle = light ? "rgba(255,255,255,0.65)" : "rgba(0,0,0,0.65)"; ctx.beginPath(); ctx.moveTo(a, b); ctx.lineTo(c, d); ctx.stroke(); };
    if (!empty && lump !== "set hard with cement") {
      const nx = r.x + r.w * 0.8, ny = r.y + r.h / 2;
      for (let i = 0; i < 11; i++) { const t = i / 10 - 0.5, len = (120 + rnd(i) * 150) * k; line(nx, ny + t * r.h * 0.35, nx - len, ny + t * r.h * 0.95, 12, i % 2); }
      for (let i = 0; i < 26; i++) { const x = r.x + rnd(i + 30) * r.w * 0.75, side = i % 2, y = r.y + (side ? r.h * (0.86 + rnd(i) * 0.1) : r.h * (0.04 + rnd(i) * 0.1)); line(x, y, x + (30 + rnd(i + 60) * 60) * k, y + (rnd(i + 90) - 0.5) * 30 * k, 9, i % 3 === 0); }
    }
    if (empty) for (let i = 0; i < 30; i++) { const x = r.x + rnd(i + 5) * r.w, y = r.y + rnd(i + 55) * r.h, a = rnd(i + 105) * 6.3, len = (50 + rnd(i) * 130) * k; line(x, y, x + Math.cos(a) * len, y + Math.sin(a) * len, 11, i % 2); }
    ctx.restore();
  }
  const src = ctx.getImageData(0, 0, n, n).data;
  const c = document.createElement("canvas"); c.width = c.height = n;
  const out = c.getContext("2d"), img = out.createImageData(n, n);
  const at = (x, y) => src[(Math.min(n - 1, Math.max(0, y)) * n + Math.min(n - 1, Math.max(0, x))) * 4] / 255;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const nx = -(at(x + 1, y) - at(x - 1, y)) * 2.2, ny = (at(x, y + 1) - at(x, y - 1)) * 2.2, l = Math.hypot(nx, ny, 1), i = (y * n + x) * 4;
    img.data[i] = (nx / l) * 127.5 + 127.5; img.data[i + 1] = (ny / l) * 127.5 + 127.5; img.data[i + 2] = (1 / l) * 127.5 + 127.5; img.data[i + 3] = 255;
  }
  out.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c); t.anisotropy = 4;
  return t;
}

// ---------- Checking ----------

// Measures the sizes the spec names, from the mesh alone. Filled sizes only for the first lump, the one they measure.
export function measure(model) {
  const { group } = model, out = {};
  const span = (P, a) => (Math.max(...P.map((p) => p[a])) - Math.min(...P.map((p) => p[a]))) * 1000;
  const body = points(group, (o) => o.name === "body"), neck = points(group, (o) => o.name === "neck");
  if (model.state === "empty") {
    out["flat length"] = { value: span(body, "x"), part: "body" };
    out["flat width"] = { value: span(body, "z"), part: "body" };
    out["empty height (not in the spec)"] = { value: +span(body, "y").toFixed(1) };
    return out;
  }
  if (model.lump === "laid and tamped" || model.lump === "set hard with cement") {
    out["filled length"] = { value: span(body, "x"), part: "body" };
    out["filled width"] = { value: span(body, "z"), part: "body" };
    out["filled height"] = { value: span(body, "y"), part: "body" };
    if (model.closure === "tied with its cord") out.neck = { value: (Math.max(...neck.map((p) => p.x)) - Math.max(...body.map((p) => p.x))) * 1000, part: "neck" };
  }
  out["girth at the fullest ring (spec prose: twice the flat width)"] = { value: +girth(group).toFixed(1) };
  return out;
}

// The distance round the body at its tallest ring.
export function girth(group) {
  const body = points(group, (o) => o.name === "body");
  const top = body.reduce((a, b) => (b.y > a.y ? b : a));
  const ring = new Map();
  for (const p of body) if (Math.abs(p.x - top.x) < 1e-6) ring.set(`${p.y.toFixed(6)} ${p.z.toFixed(6)}`, p);
  const cy = [...ring.values()].reduce((a, p) => a + p.y, 0) / ring.size;
  const list = [...ring.values()].sort((a, b) => Math.atan2(a.y - cy, a.z) - Math.atan2(b.y - cy, b.z));
  return list.reduce((sum, p, i) => { const q = list[(i + 1) % list.length]; return sum + Math.hypot(p.y - q.y, p.z - q.z); }, 0) * 1000;
}

// Checks sizes that can't fit together. Used by the range test. guess 20: what counts as not fitting is the probe's own reading
export function fits(spec, picks) {
  const { sizes: s } = resolve(spec.facts, null, picks);
  const problems = [];
  const L = s["filled length"], W = s["filled width"], H = s["filled height"], N = s.neck;
  if (L < 1.2 * W) problems.push(`hardly a long side: the filled bag is ${L.toFixed(0)} long and ${W.toFixed(0)} wide`);
  const need = L + N + H;
  if (need > s["flat length"] + 0.5) problems.push(`the cloth runs short: body, neck and both ends need about ${need.toFixed(0)} mm of a ${s["flat length"].toFixed(0)} mm bag`);
  return problems;
}

// Named parts: the body, and the neck (named by its size). The tie cord and seam are drawn in the texture.
const PART_OF = (n) => (n === "neck" ? "body" : n);   // the neck is the bag's own cloth: part of the main shape

export function build(spec, options) {
  const model = buildModel(spec, options);
  nameParts(model.group, PART_OF);
  return model;
}
