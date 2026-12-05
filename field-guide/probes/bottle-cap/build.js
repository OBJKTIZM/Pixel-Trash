// Probe: bottle cap. Builds every variant, state and both damages from spec.json, and measures them back.
// Built only from the spec, the shared lists and the map's rules. Each "guess N" is explained in report.md.
import { THREE, mm, resolve, spin, finish, points, canvasTexture, along } from "../tools/probe.js";

export const damages = ["bent", "flattened"];   // both damages the block lists

const SHEET = 0.2;                 // guess 3: the sheet's thickness, mm
const FOLD = 30;                   // guess 14: how far the lifted side folds up, degrees
const FLAT_HEIGHT = 1;             // guess 16: how thick a flattened cap is, mm

// Texture layout, in UV. guess 10: the top's print gets the most room; the skirt and shoulder are one strip.
const LAYOUT = {
  top: { polar: [0.25, 0.74, 0.23] },
  liner: { polar: [0.75, 0.74, 0.23] },
  wall: { rect: [0, 0.27, 1, 0.47] },
  inside: { rect: [0, 0.03, 1, 0.23] },
  broken: [0.485, 0.945, 0.515, 0.985],   // map part 3: a small spot for broken edges. Neither damage here uses it.
};

// The profile's rings in mm, as [radius, height]: skirt's edge, skirt's top, top's edge (the block's 3 rings).
function rings(s, state) {
  const H = s.height, rs = s["shoulder radius"];
  const topR = s["inside diameter"] / 2 + SHEET;                      // guess 4: the inside diameter is at the skirt's top, the outside one sheet further out
  const edgeR = s[state === "unused" ? "uncrimped diameter" : "crimped diameter"] / 2;   // guess 5 (crimped) and guess 6 (unused)
  const outer = [[edgeR, 0], [topR, H - rs], [topR - rs, H]];         // guess 2: the shoulder is the straight slant between its two rings
  const inner = [[topR - rs, H - SHEET], [topR - SHEET, H - rs], [edgeR, 0]];   // guess 7: inside and outside meet at the skirt's edge
  return { outer, inner };
}

export function build(spec, { variant, state = "crimped", damage = null, sizes: picks = {}, picks: chosen = {}, switches: flipped = {} }) {   // the spec has no picks or switches yet
  const facts = spec.facts;
  const { sizes: s, material, states } = resolve(facts, variant, picks, { picks: chosen, switches: flipped });
  const named = [];   // every place the build had to know a variant by name: none, both variants differ in sizes only
  const cls = spec.classes[variant]?.class ?? "tiny";
  const sides = spec.shared.classTable[cls].sides.at(-1);   // guess 1: the class gives 6 to 8

  if (state === "unused" && damage === "bent") damage = null;   // from the prose only: an unused cap is never bent

  // UV places along each strip come from the crimped cap, so every state and damage uses the same layout.
  const whole = rings(s, states[0]);
  const wallAt = along(whole.outer), insideAt = along(whole.inner);

  let { outer, inner } = rings(s, state);
  if (damage === "flattened") {
    // guess 16: the skirt and shoulder are pressed out and down: edge at the uncrimped diameter, the top flat at 1 mm, its width unchanged
    const edgeR = s["uncrimped diameter"] / 2, topEdge = outer[2][0], midR = topEdge + (edgeR - topEdge) * (1 - wallAt[1]);
    outer = [[edgeR, 0], [midR, FLAT_HEIGHT / 2], [topEdge, FLAT_HEIGHT]];
    inner = [[topEdge, FLAT_HEIGHT - SHEET], [midR, FLAT_HEIGHT / 2 - SHEET], [edgeR, 0]];
  }

  const m = (list) => list.map(([r, y]) => [mm(r), mm(y)]);
  const topEdge = m(outer)[2], inTop = m(inner)[0];
  const part = (name, mesh, profile, uv, opts) => { const g = spin(profile, sides, uv, opts); g.name = name; g.userData.mesh = mesh; return g; };
  let geos = [
    // guess 9: the skirt and shoulder shade smooth together (the "rounded shoulder"), with a hard edge at the flat top
    part("skirt and shoulder", "body", m(outer), LAYOUT.wall, { fractions: wallAt }),
    part("top", "body", [topEdge, [0, topEdge[1]]], LAYOUT.top),
    part("liner", "liner", [[0, inTop[1]], inTop], LAYOUT.liner),   // guess 8: the liner is the flat inside of the top, with no thickness of its own
    part("inside", "inner face", m(inner), LAYOUT.inside, { fractions: insideAt }),
  ];

  if (damage === "bent") {
    // guess 14: the lifted side is the front (+Z). The fold line is a third of the cap's width in from that edge.
    const R = mm(s["crimped diameter"] / 2), z0 = R - (2 * R) / 3, axisY = mm(s.height);
    const edgeOut = mm(s["uncrimped diameter"] / 2);
    geos = geos.flatMap((g) => cut(g, z0));
    const splay = (x, y, z) => {
      const k = y > 1e-7 ? 1 : edgeOut / R;                              // guess 15: the lifted side's skirt edge splays out to the uncrimped width
      return [x * k, z * k];
    };
    for (const g of geos) bend(g, z0, axisY, THREE.MathUtils.degToRad(FOLD), splay);
  }

  finish(geos);
  const texSize = spec.shared.classTable[cls].texture;
  const { texture, canvas } = canvasTexture(texSize, (ctx, n) => paint(ctx, n, { s, whole }));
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

  const sizes = { ...s };
  delete sizes[state === "unused" ? "crimped diameter" : "uncrimped diameter"];   // each state shows one of the two
  const topUV = LAYOUT.top.polar;
  return { group, canvas, normalCanvas: normal.canvas, texSize, material, sizes, named, sides, state, frontUV: [topUV[0], topUV[1] + topUV[2] * 0.6], frontMesh: "body" };
}

// Cuts a geometry by the plane z = z0, so a fold can run straight across. Returns [the side that stays, the side that lifts].
function cut(g, z0) {
  const p = g.attributes.position, uv = g.attributes.uv, idx = g.index.array;
  const out = [{ pos: [], uv: [] }, { pos: [], uv: [] }];
  const vert = (i) => [p.getX(i), p.getY(i), p.getZ(i), uv.getX(i), uv.getY(i)];
  const eps = 1e-8;
  for (let t = 0; t < idx.length; t += 3) {
    const tri = [vert(idx[t]), vert(idx[t + 1]), vert(idx[t + 2])];
    [-1, 1].forEach((sign, side) => {
      const poly = [];
      tri.forEach((a, i) => {
        const b = tri[(i + 1) % 3], da = sign * (a[2] - z0), db = sign * (b[2] - z0);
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

// Folds everything beyond the line z = z0 up around that line, level with the top. Points on the line, on both
// sides of the cut, meet halfway through the fold, so nothing gaps.
function bend(g, z0, axisY, angle, splay) {
  const p = g.attributes.position, eps = 1e-7;
  for (let i = 0; i < p.count; i++) {
    const was = p.getZ(i) - z0, dy = p.getY(i) - axisY;
    if (was < -eps) continue;                                                              // the side that stays
    if (was <= eps) { p.setZ(i, z0 - dy * Math.tan(angle / 2)); continue; }                // on the line
    const [x, z] = splay(p.getX(i), p.getY(i), p.getZ(i)), dz = z - z0;
    p.setXYZ(i, x, axisY + dy * Math.cos(angle) + dz * Math.sin(angle), z0 + dz * Math.cos(angle) - dy * Math.sin(angle));
  }
}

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

// guess 12: tints and print are placeholders. "gold" for the inside is one of the two the prose names.
function paint(ctx, n, { s, whole }) {
  const tint = { cap: "#b3262e", "inside lacquer": "#b59a55", liner: "#dcd9cf" };
  ctx.fillStyle = tint.cap; ctx.fillRect(0, n * 0.25, n, n * 0.75);                     // top and outside strip
  ctx.fillStyle = tint["inside lacquer"]; ctx.fillRect(0, 0, n, n * 0.25);              // inside strip
  const disc = ([u, v, r], fill) => { ctx.fillStyle = fill; ctx.beginPath(); ctx.arc(u * n, v * n, r * n, 0, 7); ctx.fill(); };
  disc([0.75, 0.74, 0.248], tint["inside lacquer"]);
  disc([0.75, 0.74, 0.232], tint.liner);
  const [bu0, bv0, bu1, bv1] = LAYOUT.broken;
  ctx.fillStyle = "#8d8f92"; ctx.fillRect(bu0 * n, bv0 * n, (bu1 - bu0) * n, (bv1 - bv0) * n);
  // The print, on the top and centered. Its top points to -Z (-v here), so it is drawn straight onto the flipped canvas.
  const [u, v, r] = LAYOUT.top.polar, topR = whole.outer[2][0], pxPerMM = (r * n) / topR;
  ctx.strokeStyle = "#f2efe6"; ctx.lineWidth = 1.2 * pxPerMM; ctx.beginPath(); ctx.arc(u * n, v * n, r * n * 0.84, 0, 7); ctx.stroke();
  // guess 13: letters as big as fit across the top inside the ring
  ctx.fillStyle = "#f2efe6"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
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
  const skirtTop = levels[1];
  const flatOf = (d) => d * Math.cos(Math.PI / sides);
  const out = {};
  const dia = (name, r, part) => (out[name] = { corners: r * 2000, flats: flatOf(r * 2000), part });
  dia(state === "unused" ? "uncrimped diameter" : "crimped diameter", Math.max(...P.map((p) => p.r)), "body");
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
      if (outer[0][0] < outer[1][0]) problems.push(`${variant} ${state}: the skirt's edge is narrower than its top`);
    }
  }
  return problems;
}
