// Probe: drink can. Builds every variant, state and one damage from spec.json, and measures them back.
// Built only from the spec, the shared lists and the map's rules. Each "guess N" is explained in report.md.
import { THREE, mm, resolve, spin, flat, finish, points, box, canvasTexture, upright } from "../tools/probe.js";

export const damages = ["crushed from the side"];   // the one damage this probe builds

export function build(spec, { variant, state = "sealed", damage = null, picks = {} }) {
  const facts = spec.facts;
  const { sizes: s, material } = resolve(facts, variant, picks);
  const named = [];   // every place the build had to know the variant by name, not just its sizes
  const cls = spec.classes[variant]?.class ?? "small";
  const sides = spec.shared.classTable[cls].sides[0];   // guess 1: the class gives 12; diameters sit on the polygon's corners

  const R = mm(s["body diameter"] / 2), H = mm(s.height), nh = mm(s["neck height"]);
  const rf = mm(s["foot diameter"] / 2), lb = mm(s["lid below rim"]);
  const flatTop = s["neck height"] === 0;
  const rn = flatTop ? R : mm(s["neck top diameter"] / 2);   // guess 12: with no neck, the rim is the body's width
  const rimW = mm(1.5);                                         // guess 5: a flat rim top 1.5 mm wide
  const lidR = rn - rimW, lidY = H - lb;
  const footRise = R - rf;                                      // guess 3: the foot rises as much as it narrows
  const dome = mm(s["body diameter"] * 0.1);                    // guess 6: the dome rises a tenth of the body width
  const bodyTop = H - nh, extra = damage ? 4 : 0;               // guess 15: damage adds 4 body rings to bend

  // guess 2: the 6 rings sit on the outside wall: foot edge, foot curve, body bottom, body top, shoulder curve, rim top
  const footCurve = [[rf, 0], [rf + (R - rf) * 0.75, footRise * 0.4], [R, footRise]];          // guess 3
  const body = [[R, footRise]];
  for (let i = 1; i <= extra; i++) body.push([R, footRise + ((bodyTop - footRise) * i) / (extra + 1)]);
  body.push([R, bodyTop]);
  const shoulder = flatTop ? null : [[R, bodyTop], [rn + (R - rn) * 0.75, H - nh * 0.5], [rn, H]];   // guess 4

  // guess 7: the label is the straight body, on the top half. The rest is laid out on the bottom half.
  const sections = [
    { name: "bottom", profile: [[0, dome], [rf * 0.55, dome * 0.7], [rf, 0]], uv: { polar: [0.375, 0.125, 0.12] } },   // guess 6
    { name: "foot", profile: footCurve, uv: { rect: [0, 0.25, 1, 0.31] }, smooth: "wall" },
    { name: "label", profile: body, uv: { rect: [0, 0.5, 1, 1] }, smooth: "wall" },
    ...(shoulder ? [{ name: "shoulder", profile: shoulder, uv: { rect: [0, 0.31, 1, 0.44] }, smooth: "wall" }] : []),
    { name: "rim top", profile: [[rn, H], [lidR, H]], uv: { rect: [0, 0.44, 1, 0.47] } },
    { name: "rim inside", profile: [[lidR, H], [lidR, lidY]], uv: { rect: [0, 0.47, 1, 0.5] } },
    { name: "lid", profile: [[lidR, lidY], [0, lidY]], uv: { polar: [0.125, 0.125, 0.12] } },
  ];
  const geos = sections.map((sec) => { const g = spin(sec.profile, sides, sec.uv); g.name = sec.name; g.userData.smooth = sec.smooth; return g; });

  // Lid parts. guess 19: the front of a round can is where the label's middle and the opening face, +Z.
  const lidUV = (x, z) => [0.125 + 0.12 * (x / lidR), 0.125 + 0.12 * (z / lidR)];
  const hex = (w, l, cz, end = 0.3) => [[-w / 2, cz - l / 2 + l * end], [0, cz - l / 2], [w / 2, cz - l / 2 + l * end], [w / 2, cz + l / 2 - l * end], [0, cz + l / 2], [-w / 2, cz + l / 2 - l * end]];
  const opW = mm(s["opening width"]), opL = mm(s["opening length"]);
  const opZ = lidR - mm(1) - opL / 2;                                                  // guess 9: toward the front, 1 mm in from the rim
  const openings = [];
  const parts = [];

  let detail = "stay tab";
  if (variant === "pull ring") { detail = "pull ring"; named.push("pull ring: the ring replaces the stay tab, and its size and shape are not given"); }   // guess 11
  if (flatTop) { detail = null; named.push("flat top: no tab (the must-haves override says so in prose, but the block still lists the stay tab)"); }       // guess 12

  if (detail === "stay tab") {   // guess 8: centered on the lid, long side front to back, six-sided, 0.8 mm thick, no underside
    const t = mm(0.8), outline = hex(mm(s["tab width"]), mm(s["tab length"]), 0, 0.25);
    const top = flat(outline, lidY + t, [0.52, 0.01, 0.74, 0.24]);
    const side = wall(outline, lidY, t, [0.52, 0.01, 0.53, 0.02]);
    parts.push(named3("tab", [top, side]));   // guess 10: an opened stay tab stays flat
  }
  if (detail === "pull ring" && state === "sealed") {   // guess 11: a flat ring as wide as the tab, hole 5/8 of that, 0.8 mm thick, at the lid's middle
    const ro = mm(s["tab width"] / 2), ri = ro * 0.625, t = mm(0.8);
    const ring = spin([[ro, lidY], [ro, lidY + t], [ri, lidY + t], [ri, lidY]], 6, { rect: [0.52, 0.01, 0.74, 0.24] });
    parts.push(named3("pull ring", [ring]));
  }
  if (flatTop) { if (state === "opened") { named.push("flat top: two punched holes, sizes and places not given"); const w = mm(8), l = mm(10);   // guess 13
    openings.push(hex(w, l, lidR - mm(2) - l / 2), hex(w, l, -(lidR - mm(2) - l / 2))); } }
  else if (state === "opened") openings.push(hex(opW, opL, opZ));
  // guess 9: the lid isn't cut. An opened can prints its opening dark on the lid, so sealed and opened share one mesh and layout.
  // guess 15: crushed from the side squeezes the body's middle to 40% across X and bulges it 20% along Z
  if (damage === "crushed from the side") {
    const crush = (g) => {
      const p = g.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const y = p.getY(i), w = Math.sin(Math.PI * THREE.MathUtils.clamp((y - footRise) / (bodyTop - footRise), 0, 1));
        p.setX(i, p.getX(i) * (1 - 0.6 * w)); p.setZ(i, p.getZ(i) * (1 + 0.2 * w));
      }
    };
    geos.forEach(crush);
  }

  finish(geos);
  // guess 17: one material for every part. Aluminum and steel are drawn the same: looks are not written yet.
  const texSize = spec.shared.classTable[cls].texture;
  const { texture, canvas } = canvasTexture(texSize, (ctx, n) => paint(ctx, n, { s, lidR, lidUV, score: !flatTop && state === "sealed" && hex(opW, opL, opZ), holes: openings, detail, flatTop, labelMM: (bodyTop - footRise) * 1000 }));
  const mat = new THREE.MeshStandardMaterial({ map: texture, metalness: 0.55, roughness: 0.38, name: material });
  const group = new THREE.Group();
  group.name = "drink can";
  group.add(new THREE.Mesh(mergeAll(geos), mat)).children[0].name = "body";
  for (const p of parts) { finish(p.geos); group.add(Object.assign(new THREE.Mesh(mergeAll(p.geos), mat), { name: p.name })); }
  return { group, canvas, texSize, named, sides, material, sizes: s, frontUV: [0.5, 0.75], printed: openings };
}

function named3(name, geos) { return { name, geos }; }

// Walls round a polygon, from y up by t, facing out.
function wall(outline, y, t, uv) {
  const pos = [], uvs = [], idx = [], n = outline.length;
  outline.forEach(([x, z]) => { pos.push(x, y, z, x, y + t, z); uvs.push(uv[0], uv[1], uv[2], uv[3]); });
  for (let i = 0; i < n; i++) { const k = (i + 1) % n; idx.push(2 * i, 2 * i + 1, 2 * k, 2 * k, 2 * i + 1, 2 * k + 1); }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  g.setIndex(idx);
  return g;
}

function mergeAll(geos) {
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

// guess 16: tints and label art are placeholders. Brand letters 25 mm tall (the map's rule for reading at 2 m).
function paint(ctx, n, { s, lidR, lidUV, score, holes, detail, flatTop, labelMM }) {
  const tint = { "label background": "#a8262d", lid: "#8f9296", tab: "#c9cbce" };
  ctx.fillStyle = tint.lid; ctx.fillRect(0, 0, n, n / 2);                              // bare metal: foot, shoulder, rim, lid, bottom
  ctx.fillStyle = "#7f8286"; ctx.beginPath(); ctx.arc(0.375 * n, 0.125 * n, 0.12 * n, 0, 7); ctx.fill();   // the bottom, a little darker
  ctx.fillStyle = tint["label background"]; ctx.fillRect(0, n / 2, n, n / 2);          // the label
  ctx.fillStyle = "#f2efe6"; ctx.fillRect(0, n * 0.6, n, n * 0.012); ctx.fillRect(0, n * 0.92, n, n * 0.012);
  const pxPerMM = (n / 2) / labelMM;
  ctx.font = `600 ${Math.round(25 * pxPerMM * 1.35)}px sans-serif`;                     // cap height about 0.74 of the font size
  upright(ctx, "PROBE", n * 0.5, n * 0.76);
  ctx.fillStyle = tint.tab; ctx.fillRect(0.52 * n, 0.01 * n, 0.22 * n, 0.23 * n);
  const shape = (poly) => { ctx.beginPath(); poly.forEach(([x, z], i) => { const [u, v] = lidUV(x, z); i ? ctx.lineTo(u * n, v * n) : ctx.moveTo(u * n, v * n); }); ctx.closePath(); };
  if (score) { ctx.strokeStyle = "#5d6064"; ctx.lineWidth = 1.5; shape(score); ctx.stroke(); }   // guess 9: the score line, printed on the sealed lid
  for (const h of holes) { ctx.fillStyle = "#141210"; shape(h); ctx.fill(); }                   // guess 9: the opening, printed dark
  if (detail === "stay tab") { ctx.fillStyle = "#6d7074"; const [u, v] = lidUV(0, 0); ctx.beginPath(); ctx.arc(u * n, v * n, 3, 0, 7); ctx.fill(); }
}

// Measures the sizes the spec names, from the mesh alone. Diameters both at the corners and across the flats.
export function measure(model) {
  const { group, sides } = model;
  const P = points(group, (o) => o.name === "body");
  const H = Math.max(...P.map((p) => p.y));
  const rMax = Math.max(...P.map((p) => p.r));
  const flatOf = (d) => d * Math.cos(Math.PI / sides);
  const out = {};
  const dia = (name, r) => (out[name] = { corners: r * 2000, flats: flatOf(r * 2000) });
  dia("body diameter", rMax);
  out.height = { value: H * 1000 };
  out["neck height"] = { value: (H - Math.max(...P.filter((p) => p.r > rMax - 1e-5).map((p) => p.y))) * 1000 };
  dia("neck top diameter", Math.max(...P.filter((p) => p.y > H - 1e-5).map((p) => p.r)));
  const lidC = P.filter((p) => p.r < 1e-6 && p.y > H / 2);
  out["lid below rim"] = { value: (H - Math.max(...lidC.map((p) => p.y))) * 1000 };
  dia("foot diameter", Math.max(...P.filter((p) => p.y < 1e-6).map((p) => p.r)));
  const partBox = (name) => { const m = group.getObjectByName(name); return m ? box(m) : null; };
  const tabPart = group.getObjectByName("tab") ? "tab" : group.getObjectByName("pull ring") ? "pull ring" : null;
  if (tabPart) { const t = partBox(tabPart); out["tab length"] = { value: (t.max.z - t.min.z) * 1000, part: tabPart }; out["tab width"] = { value: (t.max.x - t.min.x) * 1000, part: tabPart }; }
  const op = model.printed[0];   // the opening is printed, so it is measured from the printed shape, not the mesh
  if (op && model.printed.length === 1) { const xs = op.map((p) => p[0]), zs = op.map((p) => p[1]); out["opening width"] = { value: (Math.max(...xs) - Math.min(...xs)) * 1000, part: "printed" }; out["opening length"] = { value: (Math.max(...zs) - Math.min(...zs)) * 1000, part: "printed" }; }
  return out;
}

// Checks a profile for sizes that can't fit together. Used by the range test.
export function fits(spec, picks) {
  const { sizes: s } = resolve(spec.facts, null, picks);
  const problems = [];
  const R = s["body diameter"] / 2, rn = s["neck height"] === 0 ? R : s["neck top diameter"] / 2, lidR = rn - 1.5;
  const footRise = R - s["foot diameter"] / 2, bodyTop = s.height - s["neck height"];
  if (bodyTop <= footRise) problems.push(`no straight body left: the foot and neck take ${(footRise + s["neck height"]).toFixed(1)} of ${s.height} mm`);
  if (s["lid below rim"] >= s.height - s["body diameter"] * 0.1) problems.push("the lid sits below the domed foot");
  if (s["opening length"] + 1 > lidR) problems.push(`the opening (${s["opening length"]} mm, 1 mm in from the rim) reaches past the lid's middle (lid radius ${lidR.toFixed(1)} mm)`);
  if (s["tab length"] / 2 > lidR) problems.push(`the tab (${s["tab length"]} mm) doesn't fit on the lid (radius ${lidR.toFixed(1)} mm)`);
  if (s["opening width"] > 2 * Math.sqrt(Math.max(0, lidR ** 2 - (lidR - 1 - s["opening length"]) ** 2))) problems.push(`the opening (${s["opening width"]} mm wide) is wider than the lid at its inner end`);
  return problems;
}
