// Probe: bottle cap. Builds every variant, state and both damages from spec.json, and measures them back.
// Built only from the spec, the shared lists and the map's rules. Each "guess N" is explained in report.md.
import { THREE, mm, resolve, spin, finish, points, canvasTexture, along, nameParts, point, detailAt } from "../tools/probe.js";

export const damages = ["bent", "flattened"];   // both damages the block lists
export const brokenSpot = [0.485, 0.945, 0.515, 0.985];   // the layout's spot for broken edges. Neither damage here uses it.

// Triangle steps, in the shared lists' order. The cap has no small parts (the flutes are already in the texture), its 3 rings
// are all named, its inside already has only the rings it is measured by, and its shoulder is already one bevel between two named
// rings: rules 1 to 5 have nothing to take. Going up, it is already at the tiny class's top count, 8.
export const ladder = {
  down: [{ rule: 6, what: "the cap drops from 8 sides to 6, the tiny class's lowest", set: { sides: 6 } }],
  up: [{ rule: 5, what: "the shoulder's slant becomes a round, with a ring at its middle", set: { roundShoulder: true } }],
};

const SHEET = 0.2;                 // the spec: the inner face is one sheet, about 0.2 mm, in from the outside
const FOLD = 30;                   // the shared lists: bent is one sharp kink of about 30 degrees
const FLAT = { height: 1 / 5, width: 1.3 };   // the shared lists: flattened goes down to about a fifth of the height, about 1.3 times as wide

// Texture layout, in UV. guess 10: the top's print gets the most room; the skirt and shoulder are one strip.
const LAYOUT = {
  top: { polar: [0.25, 0.74, 0.23] },
  liner: { polar: [0.75, 0.74, 0.23] },
  wall: { rect: [0, 0.27, 1, 0.47] },
  inside: { rect: [0, 0.03, 1, 0.23] },
  broken: brokenSpot,
};

// The profile's rings in mm, as [radius, height]: skirt's edge, skirt's top, top's edge (the block's 3 rings).
// The spec: the skirt's top is the skirt top diameter in both states; the edge is the crimped (narrower) or uncrimped (wider) diameter;
// the shoulder is one slant, a shoulder radius down and in.
function rings(s, state) {
  const H = s.height, rs = s["shoulder radius"];
  const topR = s["skirt top diameter"] / 2, inR = s["inside diameter"] / 2;
  const edgeR = s[state === "unused" ? "uncrimped diameter" : "crimped diameter"] / 2;
  const outer = [[edgeR, 0], [topR, H - rs], [topR - rs, H]];
  // guess 4: the inside wall is the inside diameter at the skirt's top, its shoulder the same slant one sheet down, and it meets
  // the outside at the skirt's edge (guess 7). The spec puts the skirt top diameter "across the flutes" and the inside 1.35 mm in,
  // which is more than one sheet: the flutes' depth, read here as the space between the two.
  const inner = [[inR - rs, H - SHEET], [inR, H - rs], [edgeR, 0]];
  return { outer, inner };
}

function buildModel(spec, { variant, state = "crimped", damage = null, sizes: picks = {}, picks: chosen = {}, switches: flipped = {}, tints: tinted = {}, fold = FOLD, step = 0, skip = [] }) {   // fold: only for a comparison shot   // the spec has no picks or switches yet; tints are its colors
  const facts = spec.facts;
  const detail = damage ? {} : detailAt(ladder, step, skip);   // damaged builds stay as built
  const { sizes: s, material, states } = resolve(facts, variant, picks, { picks: chosen, switches: flipped });
  const named = [];   // every place the build had to know a variant by name: none, both variants differ in sizes only
  const cls = spec.classes[variant]?.class ?? "tiny";
  const fullSides = spec.shared.classTable[cls].sides.at(-1);   // guess 1: the class gives 6 to 8
  // step guess: one step straight to 6, skipping 7: an odd count puts no corner at the front, and the box-centred pivot would leave the axis
  const sides = detail.sides ?? fullSides;

  if (state === "unused" && damage === "bent") damage = null;   // from the prose only: an unused cap is never bent

  // UV places along each strip come from the crimped cap, so every state and damage uses the same layout.
  const whole = rings(s, states[0]);
  const wallAt = along(whole.outer), insideAt = along(whole.inner);

  let { outer, inner } = rings(s, state);
  const m = (list) => list.map(([r, y]) => [mm(r), mm(y)]);
  const part = (name, mesh, profile, uv, opts) => { const g = spin(profile, sides, uv, opts); g.name = name; g.userData.mesh = mesh; return g; };
  let geos;
  if (damage === "flattened") geos = flattened({ ...s, facts }, sides, { wallAt, insideAt, whole });
  else {
    const topEdge = m(outer)[2], inTop = m(inner)[0];
    // A triangle step may round the shoulder: a ring at its middle. step guess: a quarter round of the shoulder radius, the ring at
    // 45 degrees on it, the inner face left as its slant (the recipe keeps insides simpler than outsides).
    const k = s["shoulder radius"] * (1 - Math.SQRT1_2);
    const wall = detail.roundShoulder ? [outer[0], outer[1], [outer[1][0] - k, outer[2][1] - k], outer[2]] : outer;
    const wallFr = detail.roundShoulder ? [wallAt[0], wallAt[1], (wallAt[1] + wallAt[2]) / 2, wallAt[2]] : wallAt;   // the middle of a symmetric round
    geos = [
      // guess 9: the skirt and shoulder shade smooth together, with a hard edge at the flat top
      part("skirt and shoulder", "body", m(wall), LAYOUT.wall, { fractions: wallFr }),
      part("top", "body", [topEdge, [0, topEdge[1]]], LAYOUT.top),
      part("liner", "liner", [[0, inTop[1]], inTop], LAYOUT.liner),   // guess 8: the liner is the flat inside of the top, with no thickness of its own
      part("inside", "inner face", m(inner), LAYOUT.inside, { fractions: insideAt }),
    ];
    // With fewer sides, the top's and liner's corners sit on the 8-sided outline in the texture, so the print stays inside the
    // texels the cap as built uses (its corners would poke past the 8-sided edge's middles).
    if (sides !== fullSides) for (const g of geos) if (g.name === "top" || g.name === "liner") onPolygon(g, (g.name === "top" ? LAYOUT.top : LAYOUT.liner).polar, fullSides);
  }

  if (damage === "bent") {
    // The spec: the opener lifts the back (-Z, where the print's top points), folding the cap up across a line a third of the way in
    // from that edge, by the shared lists' 30 degrees, and the flutes on that side splay out to the uncrimped diameter.
    const R = mm(s["skirt top diameter"] / 2), z0 = -R / 3, axisY = mm(s.height);   // guess 14: the third is of the cap's widest width, the skirt's top
    const edgeIn = mm(s["crimped diameter"] / 2), edgeOut = mm(s["uncrimped diameter"] / 2);
    geos = geos.flatMap((g) => cut(g, z0, -1));
    const splay = (x, y, z) => {
      const k = y > 1e-7 ? 1 : edgeOut / edgeIn;                       // only the skirt's edge ring moves out
      return [x * k, z * k];
    };
    for (const g of geos) bend(g, z0, axisY, THREE.MathUtils.degToRad(fold), splay, -1);
  }

  finish(geos);
  const texSize = spec.shared.classTable[cls].texture;
  const { texture, canvas } = canvasTexture(texSize, (ctx, n) => paint(ctx, n, { s, whole, facts, wallAt, insideAt, tint: tintsOf(facts, variant, chosen, tinted) }));
  const normal = canvasTexture(texSize, (ctx, n) => flutes(ctx, n, facts, { wallAt, insideAt }));
  normal.texture.colorSpace = THREE.NoColorSpace;
  // guess 11: one painted-steel material for the whole cap, liner included. The flutes are a normal map in the same texture set.
  const mat = new THREE.MeshStandardMaterial({ map: texture, normalMap: normal.texture, metalness: 0.45, roughness: 0.4, name: "painted steel" });

  const group = new THREE.Group();
  group.name = "bottle cap";
  for (const name of ["body", "inner face", "liner"]) group.add(Object.assign(new THREE.Mesh(mergeAll(geos.filter((g) => g.userData.mesh === name)), mat), { name }));

  // The pivot sits at the center of the base, also after a damage moves things.
  const b = new THREE.Box3().setFromObject(group), c = b.getCenter(new THREE.Vector3());
  group.children.forEach((o) => o.geometry.translate(-c.x, -b.min.y, -c.z));
  // The spec's three rings, for outline editing (map part 6), each at its front point, moved with the pivot.
  if (!damage) group.userData.points = [["skirt edge", outer[0]], ["skirt top", outer[1]], ["top edge", outer[2]]]
    .map(([id, [rad, y]]) => point(id, "body", "ring", [-c.x, mm(y) - b.min.y, mm(rad) - c.z]));

  const sizes = { ...s };
  delete sizes[state === "unused" ? "crimped diameter" : "uncrimped diameter"];   // each state shows one of the two
  const topUV = LAYOUT.top.polar;
  return { group, canvas, normalCanvas: normal.canvas, texSize, material, sizes, named, sides, state, roundShoulder: !!detail.roundShoulder, frontUV: [topUV[0], topUV[1] + topUV[2] * 0.6], frontMesh: "body" };
}

// Moves a polar-mapped geometry's UVs in, so each point sits on the outline of an n-sided polygon (corners at multiples of 2pi/n
// from the back, as spin lays them) rather than on the circle.
function onPolygon(g, [cu, cv], n) {
  const uv = g.attributes.uv, step = (2 * Math.PI) / n;
  for (let i = 0; i < uv.count; i++) {
    const du = uv.getX(i) - cu, dv = uv.getY(i) - cv, a = Math.atan2(du, dv);
    const off = ((((a + Math.PI) % step) + step) % step) - step / 2, k = Math.cos(step / 2) / Math.cos(off);
    uv.setXY(i, cu + du * k, cv + dv * k);
  }
}

// Cuts a geometry by the plane z = z0, so a fold can run straight across. Returns [the side that stays, the side that lifts].
// dir is the lifting side: +1 for z > z0, -1 for z < z0.
function cut(g, z0, dir = 1) {
  const p = g.attributes.position, uv = g.attributes.uv, idx = g.index.array;
  const out = [{ pos: [], uv: [] }, { pos: [], uv: [] }];
  const vert = (i) => [p.getX(i), p.getY(i), p.getZ(i), uv.getX(i), uv.getY(i)];
  const eps = 1e-8;
  for (let t = 0; t < idx.length; t += 3) {
    const tri = [vert(idx[t]), vert(idx[t + 1]), vert(idx[t + 2])];
    [-1, 1].forEach((sign, side) => {
      const poly = [];
      tri.forEach((a, i) => {
        const b = tri[(i + 1) % 3], da = sign * dir * (a[2] - z0), db = sign * dir * (b[2] - z0);
        if (da >= -eps) poly.push(a);
        if ((da > eps && db < -eps) || (da < -eps && db > eps)) { const k = da / (da - db); poly.push(a.map((v, n) => v + (b[n] - v) * k)); }
      });
      for (let i = 1; i < poly.length - 1; i++) {
        const [a, b, c] = [poly[0], poly[i], poly[i + 1]];
        const e1 = [0, 1, 2].map((n) => b[n] - a[n]), e2 = [0, 1, 2].map((n) => c[n] - a[n]);
        if (Math.hypot(e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]) < 1e-12) continue;   // a sliver on the line
        for (const v of [a, b, c]) { out[side].pos.push(v[0], v[1], v[2]); out[side].uv.push(v[3], v[4]); }
      }
    });
  }
  return out.flatMap((o, side) => {
    if (!o.pos.length) return [];
    const n = new THREE.BufferGeometry();
    n.setAttribute("position", new THREE.Float32BufferAttribute(o.pos, 3));
    n.setAttribute("uv", new THREE.Float32BufferAttribute(o.uv, 2));
    n.setIndex([...Array(o.pos.length / 3).keys()]);
    n.name = g.name;
    n.userData = { mesh: g.userData.mesh, flap: side === 1, smooth: `${g.name} ${side}` };
    return [n];
  });
}

// Folds everything beyond the line z = z0 (on the dir side) up around that line, level with the top. Points on the line, on both
// sides of the cut, meet halfway through the fold, so nothing gaps.
function bend(g, z0, axisY, angle, splay, dir = 1) {
  const p = g.attributes.position, eps = 1e-7;
  for (let i = 0; i < p.count; i++) {
    const was = dir * (p.getZ(i) - z0), dy = p.getY(i) - axisY;
    if (was < -eps) continue;                                                              // the side that stays
    if (was <= eps) { p.setZ(i, z0 - dir * dy * Math.tan(angle / 2)); continue; }          // on the line
    const [x, z] = splay(p.getX(i), p.getY(i), p.getZ(i)), dz = dir * (z - z0);
    p.setXYZ(i, x, axisY + dy * Math.cos(angle) + dz * Math.sin(angle), z0 + dir * (dz * Math.cos(angle) - dy * Math.sin(angle)));
  }
}

// The flattened cap. The spec: the skirt pressed out into a flat frilled ring, a point at each of the 21 flutes, the top flat with
// its print. The shared lists: down to about a fifth of the height, about 1.3 times as wide. Built as fans round the axis rather than
// a spin, so the outline can have its 21 points; every piece keeps its place on the whole cap's texture.
function flattened(s, sides, { wallAt, insideAt, whole }) {
  const count = flutesOf(s.facts);
  const H = mm(s.height * FLAT.height), sheet = mm(SHEET);
  const topR = mm(whole.outer[2][0]);                                   // guess 16: the top keeps its width
  const tipR = mm((s["skirt top diameter"] / 2) * FLAT.width);          // guess 16: "1.3 times as wide" is the widest, at the flute tips
  const dipR = tipR - mm(1.2);                                          // guess 18: the outline dips 1.2 mm between tips
  const angle = (k) => (k / count) * Math.PI * 2;                       // tip k; its dip is at k + 0.5
  const at = (r, a, y) => [r * Math.sin(a), y, r * Math.cos(a)];
  // The top and liner keep the whole cap's 8-sided outline: their edge points sit on the polygon, so the print lands as on the whole cap.
  const toPolygon = (a) => Math.cos(Math.PI / sides) / Math.cos(Math.abs(((((a % (2 * Math.PI / sides)) + 2 * Math.PI / sides) % (2 * Math.PI / sides))) - Math.PI / sides));
  const polar = ([cu, cv, rad], r, a, rMax) => [cu + Math.sin(a) * rad * (r / rMax) * toPolygon(a), cv + Math.cos(a) * rad * (r / rMax) * toPolygon(a)];
  const strip = ([u0, v0, u1, v1], a, f) => [u0 + (u1 - u0) * (((a / (Math.PI * 2)) + 0.5) % 1), v0 + (v1 - v0) * f];
  const geo = (name, mesh, tris) => {
    const pos = [], uv = [];
    for (const t of tris) for (const [p, q] of t) { pos.push(...p); uv.push(...q); }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex([...Array(pos.length / 3).keys()]);
    g.name = name; g.userData = { mesh, smooth: name };
    return g;
  };
  // guess 20: the ring falls from the top's edge to the outline, the tips pressed flat to the ground and the dips raised a little, so
  // the frill waves. Underneath, the same ring one sheet down; the two meet at the outline.
  const tipY = 0, dipY = H * 0.35;
  const top = [], liner = [], frill = [], under = [];
  const edgeV = wallAt[1], innerV = insideAt[1];   // where the skirt meets the shoulder on each strip
  for (let k = 0; k < count; k++) {
    const a0 = angle(k), a1 = angle(k + 1), am = angle(k + 0.5);
    const edge = (a) => topR * toPolygon(a);
    const ui = (a) => [at(edge(a), a, H), polar(LAYOUT.top.polar, topR, a, topR)];
    top.push([[[0, H, 0], LAYOUT.top.polar.slice(0, 2)], ui(a0), ui(a1)]);
    const li = (a) => [at(edge(a), a, H - sheet), polar(LAYOUT.liner.polar, topR, a, topR)];
    liner.push([[[0, H - sheet, 0], LAYOUT.liner.polar.slice(0, 2)], li(a1), li(a0)]);
    // outside: the top's edge on the shoulder end of the wall strip, the tips and dips on the skirt's edge end
    const o = (r, a, y, f) => [at(r, a, y), strip(LAYOUT.wall.rect, a, f)];
    const i0 = o(edge(a0), a0, H, 1), i1 = o(edge(a1), a1, H, 1), t0 = o(tipR, a0, tipY, 0), t1 = o(tipR, a1, tipY, 0), d = o(dipR, am, dipY, edgeV * 0.5);
    frill.push([i0, t0, d], [i0, d, i1], [i1, d, t1]);
    const u = (r, a, y, f) => [at(r, a, y), strip(LAYOUT.inside.rect, a, f)];
    const j0 = u(edge(a0), a0, H - sheet, 0), j1 = u(edge(a1), a1, H - sheet, 0), s0 = u(tipR, a0, tipY, 1), s1 = u(tipR, a1, tipY, 1), e = u(dipR, am, dipY, 1 - (1 - innerV) * 0.5);
    under.push([j0, e, s0], [j0, j1, e], [j1, s1, e]);
  }
  return [geo("top", "body", top), geo("skirt and shoulder", "body", frill), geo("liner", "liner", liner), geo("inside", "inner face", under)];
}

const flutesOf = (facts) => Number(facts.shape["fixed details"].find((p) => p.startsWith("fluted skirt")).match(/(\d+) flutes/)[1]);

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

// Tints, written like picks (format 7): each zone's first color is the default. A variant's own tints replace the object's in those
// zones; a color chosen comes in `tints` (the browser's Texture panel), or among the picks by its zone's name, unless a pick has
// that name. guess 12: the shade for each color word and the print are placeholders (the same shades as the beer bottle's).
const COLOR = { "plain metal": "#b9bcbf", gold: "#c9a23a", clear: "#c4c6c2", "off-white": "#e6e1d4", "pale gray": "#c9cbc8", red: "#a3201b", green: "#2f6b34", blue: "#24508c", black: "#1d1f23", white: "#efe9dc", brown: "#7a4a1c" };
function tintsOf(facts, variant, picks = {}, tints = {}) {
  const own = { ...(facts.tints || {}), ...(facts.variants?.[variant]?.tints || {}) }, out = {};
  for (const [zone, words] of Object.entries(own)) {
    const word = tints[zone] ?? (facts.picks?.[zone] == null ? picks[zone] : undefined) ?? String(words).split(/\s+or\s+|,\s*/)[0].trim();
    out[zone] = COLOR[word] ?? (/^#[0-9a-f]{6}$/i.test(word) ? word : "#888888");
  }
  return out;
}
const lightness = (hex) => [1, 3, 5].reduce((a, i, k) => a + parseInt(hex.slice(i, i + 2), 16) * [0.3, 0.59, 0.11][k], 0) / 255;

function paint(ctx, n, { s, whole, facts, wallAt, insideAt, tint }) {
  ctx.fillStyle = tint.cap; ctx.fillRect(0, n * 0.25, n, n * 0.75);                     // top and outside strip
  ctx.fillStyle = tint["inside lacquer"]; ctx.fillRect(0, 0, n, n * 0.25);              // inside strip
  // The spec: the flutes are shaded dark and light in the color texture, so the skirt reads striped at arm's length.
  // guess 19: a light stripe and a dark one per flute, light where the normal map faces the light, 18% either way.
  const count = flutesOf(facts);
  const shade = ([u0, v0, u1, v1], from, to, base) => {
    for (let x = 0; x < n; x++) {
      const k = Math.sin(((x + 0.5) / n - 0.5) * Math.PI * 2 * count) * 0.18;
      ctx.fillStyle = k > 0 ? `rgba(255,255,255,${k})` : `rgba(0,0,0,${-k})`;
      const y0 = (v0 + (v1 - v0) * from) * n, y1 = (v0 + (v1 - v0) * to) * n;
      ctx.fillRect(x, y0, 1, y1 - y0);
    }
  };
  shade(LAYOUT.wall.rect, -0.1, wallAt[1]);
  shade(LAYOUT.inside.rect, insideAt[1], 1.1);
  const disc = ([u, v, r], fill) => { ctx.fillStyle = fill; ctx.beginPath(); ctx.arc(u * n, v * n, r * n, 0, 7); ctx.fill(); };
  disc([0.75, 0.74, 0.248], tint["inside lacquer"]);
  disc([0.75, 0.74, 0.232], tint.liner);
  const [bu0, bv0, bu1, bv1] = LAYOUT.broken;
  ctx.fillStyle = "#8d8f92"; ctx.fillRect(bu0 * n, bv0 * n, (bu1 - bu0) * n, (bv1 - bv0) * n);
  // The print, on the top and centered. Its top points to -Z (-v here), so it is drawn straight onto the flipped canvas.
  const [u, v, r] = LAYOUT.top.polar, topR = whole.outer[2][0], pxPerMM = (r * n) / topR;
  const ink = lightness(tint.cap) > 0.55 ? "#3a3c40" : "#f2efe6";   // guess 12: the print stands apart from the cap's color
  ctx.strokeStyle = ink; ctx.lineWidth = 1.2 * pxPerMM; ctx.beginPath(); ctx.arc(u * n, v * n, r * n * 0.84, 0, 7); ctx.stroke();
  // guess 13: letters as big as fit across the top inside the ring
  ctx.fillStyle = ink; ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.font = "800 20px sans-serif";
  const size = (20 * r * n * 1.5) / ctx.measureText("PROBE").width;
  ctx.font = `800 ${size.toFixed(1)}px sans-serif`;
  ctx.fillText("PROBE", u * n, v * n);
}

// The flutes, as a normal map: the number comes from the part's phrase. guess 17: a smooth wave tilting the surface up to 37 degrees,
// on the skirt only (not the shoulder), outside and inside.
function flutes(ctx, n, facts, { wallAt, insideAt }) {
  const phrase = facts.shape["fixed details"].find((p) => p.startsWith("fluted skirt"));
  const count = Number(phrase.match(/(\d+) flutes/)[1]);
  ctx.fillStyle = "rgb(128,128,255)"; ctx.fillRect(0, 0, n, n);
  const band = ([, v0, , v1], from, to) => {
    for (let x = 0; x < n; x++) {
      const nx = 0.6 * Math.sin(((x + 0.5) / n - 0.5) * Math.PI * 2 * count);
      ctx.fillStyle = `rgb(${Math.round((nx * 0.5 + 0.5) * 255)},128,${Math.round((Math.sqrt(1 - nx * nx) * 0.5 + 0.5) * 255)})`;
      const y0 = (v0 + (v1 - v0) * from) * n, y1 = (v0 + (v1 - v0) * to) * n;
      ctx.fillRect(x, y0, 1, y1 - y0);
    }
  };
  band(LAYOUT.wall.rect, -0.1, wallAt[1]);        // a little past the strip's edge, so nothing bleeds in
  band(LAYOUT.inside.rect, insideAt[1], 1.1);
}

// Measures the sizes the spec names, from the mesh alone. Diameters both at the corners and across the flats.
export function measure(model) {
  const { group, sides, state } = model;
  const P = points(group, (o) => o.name === "body"), I = points(group, (o) => o.name === "inner face");
  const H = Math.max(...P.map((p) => p.y));
  const levels = [...new Set(P.map((p) => Math.round(p.y * 1e7)))].sort((a, b) => b - a).map((y) => y / 1e7);
  const skirtTop = levels[model.roundShoulder ? 2 : 1];   // a rounded shoulder (a triangle step) puts a ring between the top and the skirt's top
  const flatOf = (d) => d * Math.cos(Math.PI / sides);
  const out = {};
  const dia = (name, r, part) => (out[name] = { corners: r * 2000, flats: flatOf(r * 2000), part });
  dia(state === "unused" ? "uncrimped diameter" : "crimped diameter", Math.max(...P.filter((p) => p.y < 1e-7).map((p) => p.r)), "body, the skirt's edge");
  dia("skirt top diameter", Math.max(...P.filter((p) => Math.abs(p.y - skirtTop) < 2e-7).map((p) => p.r)), "body, the skirt's top");
  dia("inside diameter", Math.max(...I.filter((p) => Math.abs(p.y - skirtTop) < 2e-7).map((p) => p.r)), "inner face");
  out.height = { value: H * 1000 };
  out["shoulder radius"] = { value: (H - skirtTop) * 1000 };
  return out;
}

// Checks for sizes that can't fit together. Used by the range test.
export function fits(spec, picks) {
  const problems = [];
  for (const variant of Object.keys(spec.facts.variants)) {
    const { sizes: s, states } = resolve(spec.facts, variant, picks);
    for (const state of states) {
      const { outer, inner } = rings(s, state);
      if (s.height - s["shoulder radius"] < 1) problems.push(`${variant} ${state}: less than 1 mm of skirt under a ${s["shoulder radius"]} mm shoulder on a ${s.height} mm cap`);
      if (inner[0][0] <= 0) problems.push(`${variant} ${state}: the shoulder leaves no flat top`);
      if (state === "unused" && outer[0][0] <= outer[1][0]) problems.push(`${variant} unused: the skirt's edge doesn't flare out past its top`);
      if (state !== "unused" && outer[0][0] >= outer[1][0]) problems.push(`${variant} ${state}: the crimped edge isn't pulled in narrower than its top`);
      if (inner[1][0] >= outer[1][0]) problems.push(`${variant} ${state}: the inside is as wide as the outside at the skirt's top`);
    }
  }
  return problems;
}

// Named parts: the body, the inner face and the liner already carry the spec's words.
const PART_OF = (n) => n;

export function build(spec, options) {
  const model = buildModel(spec, options);
  nameParts(model.group, PART_OF);
  return model;
}
