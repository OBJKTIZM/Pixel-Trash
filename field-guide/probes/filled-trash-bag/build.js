// Probe: filled trash bag. Builds every variant, state, damage and pick from spec.json, and measures them back.
// Built from the spec, the shared lists and the map's rules. Each "guess N" is explained in report.md.
import { THREE, mm, resolve, finish, points, canvasTexture, nameParts, detailAt } from "../tools/probe.js";

export const damages = ["torn", "flattened", "melted"];

// Triangle steps, in the shared lists' order. Rule 1 has nothing to take: the knot, its ears, the drawstring and the open mouth are
// the closure, a must-have, and the twist tie is printed already. Rules 3, 4 and 5 have no small round parts, insides or rounded
// edges to work on. Going up, rule 6 has nothing to give: the lump is built at the class's top count, 16.
export const ladder = {
  down: [
    { rule: 2, what: "the lump drops three of its 11 rings that only smooth its curve, to 8, about half its sides as the recipe asks", set: { fewerRings: true } },
    { rule: 6, what: "the lump, its neck and its closure go from 16 sides round to the class's lowest count, 12", set: { sides: 12 } },
  ],
  up: [
    { rule: 2, what: "the lump's upper half gets a ring between each pair, on the curve through them", set: { moreRings: true } },
  ],
};
// step guess: the rings that only smooth: just above the ground patch, halfway down from the shoulder, and just under the top.
// The ground patch's edge, the widest ring, the top and ring 4 (where the corner presses out) stay.
const SMOOTHING = [1, 5, 9];

export const LUMPS = ["full and round", "press out", "slump", "overstuff"];
export const CLOSURES = ["flaps knotted", "drawstring tied in a bow", "twist tie"];

// guess 3: the first lump's teardrop. Each ring: [height as a share of filled height, width as a share of filled width, gather depth at the top]
const TEARDROP = [
  [0, 0.72, 0], [0.04, 0.9, 0], [0.12, 0.985, 0], [0.25, 1, 0], [0.42, 0.955, 0], [0.57, 0.86, 0],
  [0.7, 0.73, 0], [0.81, 0.56, 0.03], [0.9, 0.4, 0.09], [0.96, 0.29, 0.14], [1, 0.24, 0.18],
];

// guess 7 to 10: what each other lump does to the first one. The spec gives words only, no sizes.
const LUMP = {
  "full and round": { w: 1, d: 1, h: 1, neck: 1, full: 1, gather: 1 },
  "press out": { w: 1, d: 1, h: 1, neck: 1, full: 1, gather: 1, bulges: true },                     // guess 7
  slump: { w: 1.1, d: 1.1, h: 0.65, neck: 1, full: 1, gather: 1, sag: true },                       // guess 8
  overstuff: { w: 1.08, d: 1.08, h: 1.08, neck: 0.5, full: 0.75, gather: 0.5, tight: true },        // guess 9
};

// guess 7: press out. [angle from the front toward +X, height share, push, half-width in degrees, half-height share]
const BULGES = [[40, 0.42, 0.17, 45, 0.2], [-65, 0.27, 0.13, 40, 0.17], [150, 0.57, 0.16, 55, 0.22], [-20, 0.62, -0.15, 40, 0.2], [100, 0.22, -0.1, 40, 0.16]];

// guess 16: the texture layout. Rects are [u0, v0, u1, v1], with a gap round each.
const UV = {
  body: [0, 0.35, 1, 1], neck: [0, 0.22, 1, 0.33], bottom: [0.1, 0.105, 0.095], mouth: [0.31, 0.105, 0.095],
  knot: [0.42, 0.01, 0.61, 0.2], string: [0.63, 0.01, 0.78, 0.2], broken: [0.8, 0.01, 0.99, 0.2],
};

function buildModel(spec, { variant, state = "tied", damage = null, sizes: picks = {}, picks: chosen = {}, switches: flipped = {}, lump: ownLump = "full and round", closure: ownClosure = "flaps knotted", corner: ownCorner, film = "#1d1f23", string = "#b8291f", mouth = "#030303", dip = 0.58, step = 0 }) {
  const detail = damage ? {} : detailAt(ladder, step);   // a damaged bag is built as it is
  const { sizes: s, material, picks: words, switches } = resolve(spec.facts, variant, picks, { picks: chosen, switches: flipped });
  // Picks and switches given, in the spec's words, win over this probe's own choices (guesses 13 and 14)
  const lump = words.lump ?? ownLump, closure = words.closure ?? ownClosure;
  // guess 23: the corner switch starts on, like every listed switch, and shows only with press out ("Corner pressing out goes with press out")
  const corner = ownCorner ?? (switches.includes("corner pressing out") && lump === "press out");
  const named = [];   // nothing here asks a variant's name: black film and knotted flaps are allowed on all three (guesses 13 and 14)
  // guess 2: the fixed "knot" and the closure pick are read as one thing: the pick says what closes the neck, and an open bag has no knot
  const L = LUMP[lump];
  const cls = spec.classes[variant]?.class ?? "medium";
  const full = spec.shared.classTable[cls].sides.at(-1), sides = detail.sides ?? full;   // guess 1: 16 of the class's 12 to 16, so points land on the front, back and both sides, and it can gather into 8 pleats

  const W = mm(s["filled width"] * L.w), D = mm(s["filled depth"] * L.d), H = mm(s["filled height"] * L.h), N = mm(s.neck * L.neck);
  const hw = W / 2, hd = D / 2;
  const rp = mm(s["filled width"]) * 0.05;   // guess 4: the neck pinches to a tenth of the filled width

  const angle = (j) => (j / sides - 0.5) * Math.PI * 2;   // j = sides / 2 faces +Z
  const ring = (y, rx, rz, gather = 0, lift = null) => Array.from({ length: sides + 1 }, (_, j) => {
    const a = angle(j % sides), k = 1 + gather * Math.cos((sides / 2) * a);
    return new THREE.Vector3(rx * k * Math.sin(a), lift ? lift(j % sides) : y, rz * k * Math.cos(a));
  });

  // ---------- The lump ----------
  // The rings as built, each with its place in the teardrop (`at`), so the texture keeps the place it had.
  let drop = TEARDROP.map((r, i) => [...r, i]);
  if (detail.fewerRings) drop = drop.filter((r) => !SMOOTHING.includes(r[3]));
  if (detail.moreRings) drop = finer(drop, 4);
  const profile = drop.map(([t, f, g]) => [t, t === 0 || t === 1 ? f : Math.pow(f, L.full), g * L.gather]), at = drop.map((r) => r[3]);
  const rings = profile.map(([t, f, g]) => ring(t * H, f * hw, f * hd, g));

  if (L.bulges) {
    rings.forEach((r, i) => r.forEach((p, j) => {
      const t = profile[i][0], deg = THREE.MathUtils.radToDeg(angle(j % sides));
      let k = 1;
      for (const [a0, t0, push, ra, rt] of BULGES) {
        const da = Math.abs(((deg - a0 + 540) % 360) - 180), d = Math.max(da / ra, Math.abs(t - t0) / rt);
        if (d < 1) k += push * Math.min(1, (1 - d) * 2.2);   // flat-topped, like a box face
      }
      p.x *= k; p.z *= k;
    }));
    fitBox(rings, W, D);   // guess 7: press out keeps the first lump's sizes
  }
  if (corner) {   // guess 10: one point on the right side, where it shows in the outline, pulled out by an eighth of the filled width
    const i = at.indexOf(4), j = Math.round(sides * (0.5 + 90 / 360)), out = W * 0.125, a = angle(j);
    const pull = (ii, jj, k) => { rings[ii][jj].x += Math.sin(a) * out * k; rings[ii][jj].z += Math.cos(a) * out * k; };
    pull(i, j, 1); pull(i - 1, j, 0.2); pull(i + 1, j, 0.2); pull(i, j - 1, 0.15); pull(i, j + 1, 0.15);
  }

  // guess 20: torn is one ragged split on the front right, from 0.13 to 0.57 of the height
  const tear = damage === "torn" ? { r0: 2, r1: 5, j0: Math.round(sides * (0.5 + 22.5 / 360)) } : null;
  if (tear) {
    const { j0 } = tear;
    const lerp = (i, j, jTo, k, dy) => { rings[i][j].lerp(rings[i][jTo], k); rings[i][j].y += H * dy; };
    lerp(3, j0, j0 + 1, 0.55, 0.02); lerp(4, j0, j0 + 1, 0.1, -0.04); lerp(3, j0 + 2, j0 + 1, 0.05, 0.03); lerp(4, j0 + 2, j0 + 1, 0.5, 0.01);
  }

  // ---------- Placing the lump's top, and the moves that bend the whole bag ----------
  // A deformation takes a point and its height share, and moves it. The neck follows the body's top.
  let bend = null, neckTilt = 0, neckShrink = 1;
  if (L.sag) { bend = (p, t) => { const k = Math.max(0, (t - 0.4) / 0.6); p.x += W * 0.22 * k * k; p.y -= H * 0.12 * k * k * (0.5 + p.x / W); }; neckTilt = 60; }   // guess 8
  if (damage === "flattened") {   // guess 21: down to about a fifth of the height, spread, the outline uneven, the neck lying out to the right
    bend = (p, t) => { const a = Math.atan2(p.x, p.z), wob = 1 + 0.09 * Math.sin(3 * a + 2) + 0.05 * Math.sin(5 * a); p.x = p.x * 1.25 * wob + W * 0.42 * t * t; p.z *= 1.3 * wob; p.y *= 0.32 - 0.14 * t * t; };
    neckTilt = 92;
  }
  if (damage === "melted") {   // guess 22
    bend = (p, t) => {
      const a = Math.atan2(p.x, p.z), wob = Math.sin(3 * a + 1) * 0.6 + Math.sin(5 * a) * 0.4;
      const spread = 1 + (t < 0.2 ? 0.38 : 0.16 * (1 - t)) * (1 + 0.45 * wob);
      p.x *= spread; p.z *= spread;
      p.y *= 0.45 * (1 + 0.28 * wob * Math.sin(Math.PI * t)) - 0.08 * t * Math.max(0, Math.sin(a * 2));
      p.x -= W * 0.12 * t * t;
    };
    neckTilt = -70; neckShrink = 0.65;
  }
  if (bend) rings.forEach((r, i) => r.forEach((p) => bend(p, profile[i][0])));

  // ---------- UVs and meshes for the lump ----------
  const vAt = fractions(TEARDROP.map(([t, f]) => new THREE.Vector2(f * mm(s["filled width"]) / 2, t * mm(s["filled height"]))));
  const vOf = (i) => { const a = at[i], k = Math.floor(a); return k === a ? vAt[a] : vAt[k] + (vAt[k + 1] - vAt[k]) * (a - k); };
  const bodyUV = (i, j) => [UV.body[0] + (UV.body[2] - UV.body[0]) * (j / sides), UV.body[1] + (UV.body[3] - UV.body[1]) * vOf(i)];
  const skip = tear ? (i, j) => i >= tear.r0 && i < tear.r1 && j >= tear.j0 && j < tear.j0 + 2 : null;
  const lumpGeo = loft(rings, bodyUV, skip);
  lumpGeo.userData.smooth = "lump";

  const ground = rings[0];
  const centre = ground.map(() => new THREE.Vector3(0, 0, 0));
  // step guess: with fewer sides, a round print spot is drawn a little smaller, inside the polygon of the full count, so the
  // fewer corners use no texel it didn't
  const inPoly = sides < full ? Math.cos(Math.PI / full) : 1;
  const polar = ([cu, cv, rad], j, k) => [cu + Math.sin(angle(j % sides)) * rad * k * inPoly, cv + Math.cos(angle(j % sides)) * rad * k * inPoly];
  const bottomGeo = loft([centre, ground.map((p) => p.clone())], (i, j) => polar(UV.bottom, j, i));
  const body = [lumpGeo, bottomGeo];
  const extra = [];   // faces that aren't the lump itself, by part name

  if (tear) {
    const { r0, r1, j0 } = tear, grid = [], filmUV = [];
    for (let i = r0; i <= r1; i++) {
      grid.push([0, 1, 2].map((c) => { const p = rings[i][j0 + c].clone(); if (i > r0 && i < r1 && c === 1) { p.x *= 0.55; p.z *= 0.55; } return p; }));
      filmUV.push([0, 1, 2].map((c) => bodyUV(i, j0 + c)));
    }
    const [u0, v0, u1, v1] = UV.broken;
    const inside = loft(grid, (i, c) => [u0 + (u1 - u0) * (0.1 + 0.4 * c), v0 + (v1 - v0) * (i / (r1 - r0))]);
    body.push(inside);
    // A flap of the split film, peeled out: it keeps the film's own spot on the sheet.
    const A = rings[3][j0].clone(), B = rings[4][j0].clone(), tip = rings[3][j0 + 1].clone().multiply(new THREE.Vector3(1.22, 0.78, 1.22));
    const fu = [bodyUV(3, j0), bodyUV(4, j0), bodyUV(3, j0 + 1)];
    body.push(tri(A, tip, B, [fu[0], fu[2], fu[1]]), tri(A, B, tip, [[u0 + 0.01, v0 + 0.01], [u0 + 0.01, v1 - 0.01], [u1 - 0.02, v0 + 0.05]]));
  }

  // ---------- The neck and its closure ----------
  const top = rings.at(-1).map((p) => p.clone());
  const topY = profile.at(-1)[0] * H, topX = profile.at(-1)[1] * hw, topZ = profile.at(-1)[1] * hd;
  const base = ring(topY, topX, topZ, profile.at(-1)[2]);   // the neck is built on the unbent top, then bent with it
  // step guess: with fewer sides, the ragged top of a frill or mouth is printed level with its low points, so its wider teeth use no
  // texel the full count's didn't
  const nuv = (y) => UV.neck[1] + (UV.neck[3] - UV.neck[1]) * THREE.MathUtils.clamp((y - topY) / N, 0, sides < full ? 0.78 : 1);
  const neckLoft = (list, name) => { const g = loft(list, (i, j) => [UV.neck[0] + (j / sides), nuv(list[i][j].y)]); g.userData.smooth = name; return g; };
  const neck = [];
  const open = state === "open";

  if (!open) {   // guess 14: with no closure asked for, the flaps are knotted
    // guess 5: the neck is a short cone from the body's top to a pinch 0.4 of the way up
    const mid = ring(topY + N * 0.2, rp * 1.5, rp * 1.25, 0.2), pinch = ring(topY + N * 0.4, rp, rp, 0.15);
    neck.push(neckLoft([base, mid, pinch], "lump"));
    if (closure === "flaps knotted") {   // guess 11: a six-sided knot, and two short ears reaching the top of the neck
      const knot = [[0.8, 0.37], [1.65, 0.48], [1.5, 0.6], [0.02, 0.68]].map(([r, h]) => hexRing(rp * r, topY + N * h));
      const [u0, v0, u1, v1] = UV.knot;
      const g = loft(knot, (i, j) => [u0 + (u1 - u0) * (j / 6) , v0 + (v1 - v0) * 0.6 * (i / 3)]);
      extra.push({ name: "knot", geos: [g] });
      const ears = [];
      for (const side of [-1, 1]) {
        const y = topY + N * 0.55;
        const a = new THREE.Vector3(side * rp * 0.1, y, rp * 0.85), b = new THREE.Vector3(side * rp * 0.1, y, -rp * 0.85), c = new THREE.Vector3(side * rp * 1.5, y, 0);
        const tip = new THREE.Vector3(side * rp * 2.7, topY + N * (side > 0 ? 1 : 0.94), side * rp * 0.4);
        const mid3 = new THREE.Vector3().add(a).add(b).add(c).add(tip).multiplyScalar(0.25);
        for (const [p, q, r] of [[a, b, tip], [b, c, tip], [c, a, tip]]) ears.push(outward(p, q, r, mid3, [[u0, v0 + (v1 - v0) * 0.65], [u0 + (u1 - u0) * 0.5, v0 + (v1 - v0) * 0.65], [u0 + (u1 - u0) * 0.25, v1]]));
      }
      extra.push({ name: "ears", geos: ears });
    } else {   // guess 12: the drawstring and the twist tie leave a frill of loose film above the pinch
      const hem = ring(0, rp * 2.3, rp * 1.8, 0.22, (j) => topY + N * (j % 2 ? 0.8 : 1));
      const waist = ring(topY + N * 0.62, rp * 1.5, rp * 1.3, 0.25);
      neck.push(neckLoft([pinch, waist, hem], "frill"));
      neck.push(neckLoft([hem, waist, pinch].map((r) => r.map((p) => new THREE.Vector3(p.x * 0.96, p.y, p.z * 0.96))), "frill inside"));
      if (closure === "drawstring tied in a bow") extra.push({ name: "drawstring", geos: bow(rp, topY + N * 0.4, N, sides, angle) });
    }
  } else {
    // guess 15: open. The neck stands loose and flares to a ragged mouth. The mouth is a dip with a dark disc printed in it.
    const waist = ring(topY + N * 0.4, mm(s["filled width"]) * 0.13, mm(s["filled depth"]) * 0.13, 0.16);
    const rim = ring(0, hw * 0.46, hd * 0.46, 0.1, (j) => topY + N * (j % 2 ? 0.78 : 1));
    neck.push(neckLoft([base, waist, rim], "lump"));
    const floorY = topY + N * (1 - dip);
    const floor = waist.map((p) => new THREE.Vector3(p.x * 0.93, floorY, p.z * 0.93));
    neck.push(neckLoft([rim.map((p) => new THREE.Vector3(p.x * 0.96, p.y, p.z * 0.96)), floor], "inside"));
    const hub = floor.map(() => new THREE.Vector3(0, floorY - N * 0.08, 0));   // dip is how far the mouth's floor sits below the rim's highest points, as a share of the neck
    const disc = loft([floor.map((p) => p.clone()), hub], (i, j) => polar(UV.mouth, j, 1 - i));
    extra.push({ name: "mouth", geos: [disc] });
  }

  if (bend || neckShrink !== 1) {   // carry the neck with the bent top, and tilt it
    const to = new THREE.Vector3();
    top.slice(0, sides).forEach((p) => to.add(p)); to.divideScalar(sides);
    const from = new THREE.Vector3(0, topY, 0), turn = new THREE.Matrix4().makeRotationZ(THREE.MathUtils.degToRad(-neckTilt));
    for (const g of [...neck, ...extra.flatMap((e) => e.geos)]) {
      const p = g.attributes.position, v = new THREE.Vector3();
      for (let i = 0; i < p.count; i++) {
        v.fromBufferAttribute(p, i).sub(from);
        const k = THREE.MathUtils.clamp(v.y / (N * 0.4), 0, 1);   // the root of the neck stays on the body
        const own = v.clone().multiply(new THREE.Vector3(neckShrink, neckShrink, neckShrink)).applyMatrix4(turn);
        const root = new THREE.Vector3(v.x * (to.y < topY ? 1.15 : 1), v.y * 0.3, v.z * (to.y < topY ? 1.15 : 1));
        v.copy(root.lerp(own, k)).add(to);
        p.setXYZ(i, v.x, Math.max(0.002, v.y), v.z);
      }
    }
  }

  // ---------- Texture and material ----------
  const parts = [{ name: "body", geos: body }, ...(neck.length ? [{ name: "neck", geos: neck }] : []), ...extra];
  finish(parts.flatMap((p) => p.geos));   // smoothed across the body and the neck, so the join does not show
  const texSize = spec.shared.classTable[cls].texture;
  const tex = textures(texSize, { film, string, mouth, tie: !open && closure === "twist tie", tight: !!L.tight, pressed: !!L.bulges });
  const mat = new THREE.MeshStandardMaterial({ map: tex.map, normalMap: tex.normal, roughness: L.tight ? 0.27 : 0.4, metalness: 0, name: material });   // guess 17

  const group = new THREE.Group();
  group.name = "filled trash bag";
  for (const p of parts) group.add(Object.assign(new THREE.Mesh(merge(p.geos), mat), { name: p.name }));
  // guess 19: pivot at the centre of the whole box, neck and flaps included. A sagged or torn bag is lopsided, so it is moved to sit centred.
  const b = new THREE.Box3().setFromObject(group), c = b.getCenter(new THREE.Vector3());
  group.children.forEach((m) => m.geometry.translate(-c.x, -b.min.y, -c.z));

  const sizes = { ...s };
  return { group, canvas: tex.canvas, normalCanvas: tex.normalCanvas, texSize, named, sides, material, sizes, state, frontUV: [0.5, UV.body[1] + (UV.body[3] - UV.body[1]) * 0.37], frontMesh: "body" };
}

// ---------- Shapes ----------

// Joins rings of points (each with the same count, the last repeating the first for a closed one). Faces out when rings go up.
function loft(rings, uv, skip = null) {
  const n = rings[0].length, pos = [], uvs = [], idx = [];
  rings.forEach((r, i) => r.forEach((p, j) => { pos.push(p.x, p.y, p.z); uvs.push(...uv(i, j)); }));
  const same = (a, b) => rings[(a / n) | 0][a % n].distanceTo(rings[(b / n) | 0][b % n]) < 1e-9;
  const add = (a, b, c) => { if (!same(a, b) && !same(b, c) && !same(a, c)) idx.push(a, b, c); };
  for (let i = 0; i < rings.length - 1; i++) for (let j = 0; j < n - 1; j++) {
    if (skip?.(i, j)) continue;
    const a = i * n + j, b = a + 1, c = a + n, d = c + 1;
    add(a, b, c); add(b, d, c);
  }
  return geometry(pos, uvs, idx);
}

function geometry(pos, uvs, idx) {
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  g.setIndex(idx);
  return g;
}

const tri = (a, b, c, uv) => geometry([a, b, c].flatMap((p) => p.toArray()), uv.flat(), [0, 1, 2]);

function outward(a, b, c, middle, uv) {
  const n = new THREE.Vector3().subVectors(b, a).cross(new THREE.Vector3().subVectors(c, a));
  return n.dot(new THREE.Vector3().subVectors(a, middle)) >= 0 ? tri(a, b, c, uv) : tri(a, c, b, [uv[0], uv[2], uv[1]]);
}

const hexRing = (r, y) => Array.from({ length: 7 }, (_, j) => { const a = (j / 6) * Math.PI * 2; return new THREE.Vector3(r * Math.sin(a), y, r * Math.cos(a)); });

// guess 12: the drawstring: a 14 mm band round the pinch, two flat loops and two tails at the front, in a 12 mm strap
function bow(rp, y, N, sides, angle) {
  const [u0, v0, u1, v1] = UV.string, geos = [];
  const band = [[1.12, -7], [1.4, 0], [1.12, 7]].map(([k, dy]) => Array.from({ length: sides + 1 }, (_, j) => {
    const a = angle(j % sides), r = rp * k * (1 + 0.15 * Math.cos((sides / 2) * a));
    return new THREE.Vector3(r * Math.sin(a), y + mm(dy), r * Math.cos(a));
  }));
  geos.push(loft(band, (i, j) => [u0 + (u1 - u0) * (j / sides), v0 + (v1 - v0) * 0.25 * (i / 2)]));
  const sheet = (inner, outer) => {   // two rows of points, drawn from both sides
    const uv = (i, j) => [u0 + (u1 - u0) * (j / (inner.length - 1)), v0 + (v1 - v0) * (0.4 + 0.5 * i)];
    geos.push(loft([inner, outer], uv), loft([outer.map((p) => p.clone()), inner.map((p) => p.clone())], (i, j) => uv(1 - i, j)));
  };
  const z = rp * 1.55, strap = mm(12), len = Math.max(rp * 2.6, mm(45));
  for (const side of [-1, 1]) {
    const cx = side * (rp * 0.4 + len / 2), cy = y + N * 0.06, a = len / 2, b = Math.min(N * 0.22, len * 0.36);
    const loop = (ra, rb) => Array.from({ length: 7 }, (_, j) => { const t = (j / 6) * Math.PI * 2; return new THREE.Vector3(cx + Math.cos(t) * ra * side, cy + Math.sin(t) * rb + side * Math.cos(t) * rb * 0.35 * side, z + rp * 0.5 * (1 + Math.cos(t))); });
    sheet(loop(a - strap, b - strap * 0.8), loop(a, b));
    const tail = (dx) => [new THREE.Vector3(side * rp * 0.25 + dx, y, z), new THREE.Vector3(side * rp * 1.2 + dx, y - N * 0.25, z + rp), new THREE.Vector3(side * rp * 1.8 + dx, y - N * 0.48, z + rp * 1.7)];
    sheet(tail(-strap / 2), tail(strap / 2));
  }
  return geos;
}

// Going up: a ring between each pair of teardrop rings from ring `from` up, on the curve through their neighbours (Catmull-Rom),
// at the place halfway between theirs. The widest ring is below `from`, so no new ring passes it.
function finer(list, from) {
  const out = [];
  list.forEach((r, i) => {
    out.push(r);
    if (r[3] < from || i === list.length - 1) return;
    const p0 = list[i - 1] ?? r, p1 = r, p2 = list[i + 1], p3 = list[i + 2] ?? p2;
    const mid = [0, 1, 2].map((k) => (-p0[k] + 9 * p1[k] + 9 * p2[k] - p3[k]) / 16);
    out.push([...mid, (p1[3] + p2[3]) / 2]);
  });
  return out;
}

// Scales rings so the whole lump is exactly W wide and D deep.
function fitBox(rings, W, D) {
  const all = rings.flat();
  const ex = (k) => Math.max(...all.map((p) => p[k])) - Math.min(...all.map((p) => p[k]));
  const kx = W / ex("x"), kz = D / ex("z");
  all.forEach((p) => { p.x *= kx; p.z *= kz; });
}

function fractions(line) {
  const len = [0];
  for (let i = 1; i < line.length; i++) len.push(len[i - 1] + line[i].distanceTo(line[i - 1]));
  return len.map((l) => l / len.at(-1));
}

function merge(geos) {
  const pos = [], nor = [], uv = [], idx = [];
  for (const g of geos) {
    const base = pos.length / 3;
    pos.push(...g.attributes.position.array); nor.push(...g.attributes.normal.array); uv.push(...g.attributes.uv.array);
    idx.push(...g.index.array.map((i) => i + base));
  }
  const m = geometry(pos, uv, idx);
  m.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  return m;
}

// ---------- Texture ----------

const cache = new Map();
function textures(size, opts) {
  const key = JSON.stringify([size, opts]);
  if (!cache.has(key)) {
    const color = canvasTexture(size, (ctx, n) => paint(ctx, n, opts));
    const height = canvasTexture(size, (ctx, n) => folds(ctx, n, opts));
    const normalCanvas = normals(soften(height.canvas, size / 220), 7);
    const normal = new THREE.CanvasTexture(normalCanvas);
    normal.anisotropy = 4;
    cache.set(key, { map: color.texture, canvas: color.canvas, normal, normalCanvas });
  }
  return cache.get(key);
}

// guess 13: the tints are black film and a red drawstring
function paint(ctx, n, { film, string, mouth, tie }) {
  const rect = ([u0, v0, u1, v1], c) => { ctx.fillStyle = c; ctx.fillRect(u0 * n, v0 * n, (u1 - u0) * n, (v1 - v0) * n); };
  rect([0, 0, 1, 1], film);
  const disc = ([u, v, r], c) => { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(u * n, v * n, r * n, 0, 7); ctx.fill(); };
  disc([UV.mouth[0], UV.mouth[1], UV.mouth[2] + 0.004], mouth);
  rect(UV.string, string);
  rect(UV.broken, "#050505");
  ctx.fillStyle = "#6a6e76"; ctx.fillRect(UV.broken[0] * n, UV.broken[1] * n, 0.025 * n, (UV.broken[3] - UV.broken[1]) * n);   // a thin pale strip for the torn edge
  if (tie) rect([0, UV.neck[1] + (UV.neck[3] - UV.neck[1]) * 0.37, 1, UV.neck[1] + (UV.neck[3] - UV.neck[1]) * 0.45], "#d8d9d4");   // guess 12: the twist tie, printed round the pinch
}

// guess 18: the folds, as heights for the normal map: long folds down from the neck, creases on the sides, wrinkles above the ground
function folds(ctx, n, { tight, pressed }) {
  ctx.fillStyle = "#808080"; ctx.fillRect(0, 0, n, n);
  let seed = 11;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const [, v0, , v1] = UV.body, h = v1 - v0;
  const stroke = (pts, width, up, rectV) => {
    ctx.save(); ctx.beginPath(); ctx.rect(0, rectV[0] * n, n, (rectV[1] - rectV[0]) * n); ctx.clip();
    for (const shift of [-1, 0, 1]) for (let k = 4; k >= 1; k--) {   // drawn three times so folds wrap round the seam
      ctx.strokeStyle = up ? "rgba(255,255,255,0.17)" : "rgba(0,0,0,0.17)";
      ctx.lineWidth = (width * k) / 4; ctx.lineCap = "round"; ctx.lineJoin = "round";
      ctx.beginPath(); pts.forEach(([u, v], i) => (i ? ctx.lineTo((u + shift) * n, v * n) : ctx.moveTo((u + shift) * n, v * n))); ctx.stroke();
    }
    ctx.restore();
  };
  const long = tight ? 8 : 18;
  for (let i = 0; i < long; i++) {
    const u = (i + rnd() * 0.6) / long, len = h * (0.18 + rnd() * (tight ? 0.18 : 0.38)), lean = (rnd() - 0.5) * 0.09;
    stroke([[u, v1], [u + lean * 0.35, v1 - len * 0.5], [u + lean, v1 - len]], n * (0.012 + rnd() * 0.012), i % 2 === 0, [v0, v1]);
  }
  for (let i = 0; i < (tight ? 8 : 34); i++) {
    const u = rnd(), v = v0 + h * (0.15 + rnd() * 0.55), du = (rnd() - 0.5) * 0.12, dv = (rnd() - 0.5) * h * 0.25;
    stroke([[u, v], [u + du * 0.5 + 0.008, v + dv * 0.5], [u + du, v + dv]], n * (0.006 + rnd() * 0.012), rnd() > 0.5, [v0, v1]);
  }
  for (let i = 0; i < (tight ? 10 : 30); i++) {
    const u = rnd(), v = v0 + h * rnd() * 0.14, du = 0.02 + rnd() * 0.05;
    stroke([[u, v], [u + du, v + (rnd() - 0.5) * h * 0.04]], n * 0.007, rnd() > 0.5, [v0, v1]);
  }
  if (pressed) for (const [a0, t0] of BULGES) {   // sharp creases round each thing pushing through
    const u = 0.5 + a0 / 360, v = v0 + h * t0 * 0.85;
    for (let k = 0; k < 6; k++) { const a = (k / 6) * 6.28 + rnd(); stroke([[u + Math.cos(a) * 0.05, v + Math.sin(a) * h * 0.1], [u + Math.cos(a) * 0.11, v + Math.sin(a) * h * 0.22]], n * 0.012, k % 2 === 0, [v0, v1]); }
  }
  for (let i = 0; i < 16; i++) { const u = i / 16 + 0.02; stroke([[u, UV.neck[1]], [u + (rnd() - 0.5) * 0.02, UV.neck[3]]], n * 0.016, i % 2 === 0, [UV.neck[1], UV.neck[3]]); }
}

function soften(source, px) {
  const c = document.createElement("canvas");
  c.width = c.height = source.width;
  const ctx = c.getContext("2d", { willReadFrequently: true });
  ctx.filter = `blur(${px}px)`;
  ctx.drawImage(source, 0, 0);
  return c;
}

function normals(source, strength) {
  const n = source.width, src = source.getContext("2d").getImageData(0, 0, n, n).data;
  const out = document.createElement("canvas");
  out.width = out.height = n;
  const ctx = out.getContext("2d"), img = ctx.createImageData(n, n);
  const at = (x, y) => src[(Math.min(n - 1, Math.max(0, y)) * n + ((x + n) % n)) * 4] / 255;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const dx = (at(x + 2, y) - at(x - 2, y)) * strength, dy = (at(x, y - 2) - at(x, y + 2)) * strength;   // canvas rows run down, v runs up
    const l = Math.hypot(dx, dy, 1), i = (y * n + x) * 4;
    img.data[i] = (-dx / l * 0.5 + 0.5) * 255; img.data[i + 1] = (-dy / l * 0.5 + 0.5) * 255; img.data[i + 2] = (1 / l * 0.5 + 0.5) * 255; img.data[i + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  return out;
}

// ---------- Measuring ----------

// guess 6: "filled" sizes are the body mesh's box; the neck is everything above the body's top
export function measure(model) {
  const body = points(model.group, (o) => o.name === "body"), all = points(model.group);
  const span = (list, k) => (Math.max(...list.map((p) => p[k])) - Math.min(...list.map((p) => p[k]))) * 1000;
  const bodyTop = Math.max(...body.map((p) => p.y));
  const out = {
    "filled height": { value: bodyTop * 1000, part: "body" },
    "filled width": { value: span(body, "x"), part: "body" },
    "filled depth": { value: span(body, "z"), part: "body" },
    neck: { value: (Math.max(...all.map((p) => p.y)) - bodyTop) * 1000, part: "neck" },
  };
  const rx = out["filled width"].value / 2, rz = out["filled depth"].value / 2, n = model.sides;
  let girth = 0;   // round the widest ring, along the polygon's edges
  for (let j = 0; j < n; j++) { const a = (j / n) * 6.283185307, b = ((j + 1) / n) * 6.283185307; girth += Math.hypot(rx * (Math.sin(b) - Math.sin(a)), rz * (Math.cos(b) - Math.cos(a))); }
  out["girth at the widest ring"] = { value: girth, part: `${girth.toFixed(0)} mm` };
  return out;
}

// Checks one corner of the ranges for sizes that can't fit together.
export function fits(spec, picks) {
  const { sizes: s } = resolve(spec.facts, null, picks);
  const problems = [];
  const film = s["filled depth"] / 2 + s["filled height"] + s.neck;   // the least film from the middle of the bottom to the top of the neck
  if (film > s["flat length"] + 0.5) problems.push(`not enough film: under the bottom, up the side and the neck take at least ${film.toFixed(0)} mm of a ${s["flat length"]} mm flat length`);
  if (s["filled height"] < s["filled depth"]) problems.push(`not a standing bag: ${s["filled height"].toFixed(0)} mm tall and ${s["filled width"].toFixed(0)} × ${s["filled depth"].toFixed(0)} mm round`);
  if (s.neck < s["filled width"] * 0.1) problems.push(`the knot (about ${(s["filled width"] * 0.1).toFixed(0)} mm across, guess 4) is wider than the neck is tall (${s.neck.toFixed(0)} mm)`);
  return problems;
}

// Named parts: the body, the neck (named by its size), the knot; the ears, drawstring and open mouth are what the closure pick makes.
const PART_OF = (n) => ({ body: "body", neck: "body", knot: "knot", ears: "closure", drawstring: "closure", mouth: "closure" })[n];

export function build(spec, options) {
  const model = buildModel(spec, options);
  nameParts(model.group, PART_OF);
  return model;
}
