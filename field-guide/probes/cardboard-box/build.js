// Probe: cardboard box. Builds every variant, state and one damage from spec.json, and measures them back.
// Built only from the spec, the shared lists and the map's rules. Each "guess N" is explained in report.md.
import { THREE, mm, resolve, points, box, canvasTexture, upright } from "../tools/probe.js";

export const damages = ["sagged"];
export const showcase = ["appliance box", "small shipping box"];   // the large one, and the one without handle holes   // the one damage this probe builds: it bends every face, so it tests the layout hardest

const V = (x, y, z) => new THREE.Vector3(x, y, z);

// A four-cornered panel, split into n by n quads so damage can bend it. Faces the side U × V points to.
// Corners: p00 at (u0, v0), p10 at (u1, v0), p01 at (u0, v1), p11 at (u1, v1) of the UV rect.
function quad(p00, p10, p01, p11, rect, n = 1) {
  const pos = [], uv = [], idx = [];
  const [u0, v0, u1, v1] = rect;
  for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) {
    const a = i / n, b = j / n;
    const p = p00.clone().multiplyScalar((1 - a) * (1 - b)).add(p10.clone().multiplyScalar(a * (1 - b))).add(p01.clone().multiplyScalar((1 - a) * b)).add(p11.clone().multiplyScalar(a * b));
    pos.push(p.x, p.y, p.z); uv.push(u0 + (u1 - u0) * a, v0 + (v1 - v0) * b);
  }
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const k = j * (n + 1) + i, r = k + n + 1;
    idx.push(k, k + 1, r + 1, k, r + 1, r);
  }
  return { pos, uv, idx };
}

// A thin slab from x0..x1, y0..y1, z0..z1: big faces get `faces` rects, the four edges get the edge strip. `skip` leaves faces out.
function slab([x0, x1], [y0, y1], [z0, z1], { top, bottom, edge, skip = [] }, n) {
  const f = [];
  if (!skip.includes("top")) f.push(quad(V(x0, y1, z1), V(x1, y1, z1), V(x0, y1, z0), V(x1, y1, z0), top, n));
  if (!skip.includes("bottom")) f.push(quad(V(x0, y0, z0), V(x1, y0, z0), V(x0, y0, z1), V(x1, y0, z1), bottom, n));
  const e = edge;
  f.push(quad(V(x0, y0, z1), V(x1, y0, z1), V(x0, y1, z1), V(x1, y1, z1), e, n));   // +z
  f.push(quad(V(x1, y0, z0), V(x0, y0, z0), V(x1, y1, z0), V(x0, y1, z0), e, n));   // -z
  f.push(quad(V(x1, y0, z1), V(x1, y0, z0), V(x1, y1, z1), V(x1, y1, z0), e, n));   // +x
  f.push(quad(V(x0, y0, z0), V(x0, y0, z1), V(x0, y1, z0), V(x0, y1, z1), e, n));   // -x
  return f;
}

function geometry(faces, matrix) {
  const pos = [], uv = [], idx = [];
  for (const f of faces) { const base = pos.length / 3; pos.push(...f.pos); uv.push(...f.uv); idx.push(...f.idx.map((i) => i + base)); }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  if (matrix) g.applyMatrix4(matrix);
  return g;
}

// Moving boxes and the appliance box may have handle holes; the prose says so by name.
const HANDLES = (v) => /moving box|appliance box/.test(v);

export function build(spec, { variant, state = "taped shut", damage = null, picks = {} }) {
  const facts = spec.facts;
  const { sizes: s, material } = resolve(facts, variant, picks);
  const named = [];
  const cls = spec.classes[variant]?.class ?? "medium";
  const t = mm(s.board), L = mm(s.length), W = mm(s.width), H = mm(s.height), f = mm(s["flap length"]), tw = mm(s["tape width"]);
  // guess 1: the sizes are inside. Outside is a board more on every wall, and the closed bottom and top are two layers of flaps.
  const Lo = L + 2 * t, Wo = W + 2 * t, Hw = H + 2 * t;   // Hw: the walls' height, from the ground to the fold
  // guess 2: length runs along x and a long side is the front, facing +Z
  const n = damage ? 6 : 1;                                // guess 15: sagging splits each face 6 by 6 so it can bend
  const handles = HANDLES(variant);
  named.push(handles ? `${variant}: handle holes, allowed by name in the prose` : `${variant}: no handle holes, by name in the prose`);

  // guess 10: the texture. Outside walls wrap the top half; inside walls below; flaps, bottom, floor, edges and tape on the rest. Gaps between parts.
  const P = 2 * (Lo + Wo), a = Lo / P, b = (Lo + Wo) / P, c = (2 * Lo + Wo) / P;
  const T = {
    out: [[0, 0.5, a, 1], [a, 0.5, b, 1], [b, 0.5, c, 1], [c, 0.5, 1, 1]],          // front, right, back, left
    in: [[0, 0.28, a, 0.49], [a, 0.28, b, 0.49], [b, 0.28, c, 0.49], [c, 0.28, 1, 0.49]],
    flapOut: [[0, 0.12, 0.24, 0.23], [0.25, 0.12, 0.49, 0.23], [0.5, 0.12, 0.61, 0.23], [0.62, 0.12, 0.73, 0.23]],   // front, back, right, left
    flapIn: [[0, 0.005, 0.24, 0.11], [0.25, 0.005, 0.49, 0.11], [0.5, 0.005, 0.61, 0.11], [0.62, 0.005, 0.73, 0.11]],
    bottom: [0.76, 0.12, 0.99, 0.23], floor: [0.76, 0.005, 0.99, 0.11],
    edge: [0, 0.24, 0.7, 0.27], tape: [0.72, 0.24, 0.99, 0.27],
  };
  const parts = [];   // [name, geometry]
  const add = (name, faces, matrix) => parts.push([name, geometry(faces, matrix)]);
  const walls = (inside) => {
    const out = [
      quad(V(-Lo / 2, 0, Wo / 2), V(Lo / 2, 0, Wo / 2), V(-Lo / 2, Hw, Wo / 2), V(Lo / 2, Hw, Wo / 2), T.out[0], n),
      quad(V(Lo / 2, 0, Wo / 2), V(Lo / 2, 0, -Wo / 2), V(Lo / 2, Hw, Wo / 2), V(Lo / 2, Hw, -Wo / 2), T.out[1], n),
      quad(V(Lo / 2, 0, -Wo / 2), V(-Lo / 2, 0, -Wo / 2), V(Lo / 2, Hw, -Wo / 2), V(-Lo / 2, Hw, -Wo / 2), T.out[2], n),
      quad(V(-Lo / 2, 0, -Wo / 2), V(-Lo / 2, 0, Wo / 2), V(-Lo / 2, Hw, -Wo / 2), V(-Lo / 2, Hw, Wo / 2), T.out[3], n),
      quad(V(-Lo / 2, 0, -Wo / 2), V(Lo / 2, 0, -Wo / 2), V(-Lo / 2, 0, Wo / 2), V(Lo / 2, 0, Wo / 2), T.bottom, n),
    ];
    if (!inside) return out;
    const y0 = 2 * t;
    return [...out,   // guess 9: open, the inside shows: inside walls, the floor, and the board's top edge
      quad(V(L / 2, y0, W / 2), V(-L / 2, y0, W / 2), V(L / 2, Hw, W / 2), V(-L / 2, Hw, W / 2), T.in[0], n),
      quad(V(L / 2, y0, -W / 2), V(L / 2, y0, W / 2), V(L / 2, Hw, -W / 2), V(L / 2, Hw, W / 2), T.in[1], n),
      quad(V(-L / 2, y0, -W / 2), V(L / 2, y0, -W / 2), V(-L / 2, Hw, -W / 2), V(L / 2, Hw, -W / 2), T.in[2], n),
      quad(V(-L / 2, y0, W / 2), V(-L / 2, y0, -W / 2), V(-L / 2, Hw, W / 2), V(-L / 2, Hw, -W / 2), T.in[3], n),
      quad(V(-L / 2, y0, W / 2), V(L / 2, y0, W / 2), V(-L / 2, y0, -W / 2), V(L / 2, y0, -W / 2), T.floor, n),
      quad(V(-Lo / 2, Hw, Wo / 2), V(Lo / 2, Hw, Wo / 2), V(-L / 2, Hw, W / 2), V(L / 2, Hw, W / 2), T.edge, n),
      quad(V(Lo / 2, Hw, Wo / 2), V(Lo / 2, Hw, -Wo / 2), V(L / 2, Hw, W / 2), V(L / 2, Hw, -W / 2), T.edge, n),
      quad(V(Lo / 2, Hw, -Wo / 2), V(-Lo / 2, Hw, -Wo / 2), V(L / 2, Hw, -W / 2), V(-L / 2, Hw, -W / 2), T.edge, n),
      quad(V(-Lo / 2, Hw, -Wo / 2), V(-Lo / 2, Hw, Wo / 2), V(-L / 2, Hw, -W / 2), V(-L / 2, Hw, W / 2), T.edge, n),
    ];
  };

  if (state === "broken down flat") {
    // guess 12: the tube pressed flat (two layers) with the flaps out: front and right panels side by side, flaps above and below
    const sx = Lo + Wo, sz = Hw + 2 * f;
    add("sheet", slab([-sx / 2, sx / 2], [0, 2 * t], [-sz / 2, sz / 2], { top: [0, 0.5, b, 1], bottom: [b, 0.5, 1, 1], edge: T.edge }, n));
  } else {
    add("walls", walls(state === "flaps open"));
    // The top flaps. guess 4: the long flaps lie over the short ones. guess 5: each is the spec's half of the inside width, from the fold,
    // so the long flaps stop two boards short of meeting.
    const flaps = [
      { name: "flap front", x: [-Lo / 2, Lo / 2], z: [Wo / 2 - f, Wo / 2], uv: 0, axis: "x", sign: 1, hinge: V(0, Hw, Wo / 2) },
      { name: "flap back", x: [-Lo / 2, Lo / 2], z: [-Wo / 2, -Wo / 2 + f], uv: 1, axis: "x", sign: -1, hinge: V(0, Hw, -Wo / 2) },
      { name: "flap right", x: [Lo / 2 - f, Lo / 2], z: [-Wo / 2, Wo / 2], uv: 2, axis: "z", sign: -1, hinge: V(Lo / 2, Hw, 0) },
      { name: "flap left", x: [-Lo / 2, -Lo / 2 + f], z: [-Wo / 2, Wo / 2], uv: 3, axis: "z", sign: 1, hinge: V(-Lo / 2, Hw, 0) },
    ];
    for (const fl of flaps) {
      const long = fl.axis === "x";
      if (state === "flaps open") {   // guess 11: open flaps lean out 20° past upright (110° from shut)
        const m = new THREE.Matrix4().makeTranslation(fl.hinge.x, fl.hinge.y, fl.hinge.z)
          .multiply(new THREE.Matrix4()[long ? "makeRotationX" : "makeRotationZ"](THREE.MathUtils.degToRad(110 * fl.sign)))
          .multiply(new THREE.Matrix4().makeTranslation(-fl.hinge.x, -fl.hinge.y, -fl.hinge.z));
        add(fl.name, slab(fl.x, [Hw, Hw + t], fl.z, { top: T.flapOut[fl.uv], bottom: T.flapIn[fl.uv], edge: T.edge }, n), m);   // the shut top face turns outward
      } else {   // shut: the short flaps lie under the long ones, so the top is two boards thick
        const y = long ? [Hw + t, Hw + 2 * t] : [Hw, Hw + t];
        add(fl.name, slab(fl.x, y, fl.z, { top: T.flapOut[fl.uv], bottom: T.flapIn[fl.uv], edge: T.edge, skip: ["bottom"] }, n));
      }
    }
    if (state === "taped shut") {   // guess 13: tape along the top seam, 60 mm down each short side. The bottom's tape is printed.
      const y = Hw + 2 * t + mm(0.3), x = Lo / 2 + mm(0.3), d = mm(60);
      add("tape", [
        quad(V(-x, y, tw / 2), V(x, y, tw / 2), V(-x, y, -tw / 2), V(x, y, -tw / 2), T.tape, n),
        quad(V(x, y - d, tw / 2), V(x, y - d, -tw / 2), V(x, y, tw / 2), V(x, y, -tw / 2), T.tape, n),
        quad(V(-x, y - d, -tw / 2), V(-x, y - d, tw / 2), V(-x, y, -tw / 2), V(-x, y, tw / 2), T.tape, n),
      ]);
    }
  }

  // guess 15: sagged, from wet. The top bows in by 8% of the width; the sides belly out by 4%, most at mid height.
  if (damage === "sagged") {
    const top = state === "broken down flat" ? 2 * t : Hw + 2 * t;
    for (const [, g] of parts) {
      const p = g.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
        const ex = 1 - (2 * x / Lo) ** 2, ez = 1 - (2 * z / Wo) ** 2, hy = Math.max(0, Math.min(1, y / top));
        const bowl = 0.08 * W * Math.max(0, ex) * Math.max(0, ez) * hy ** 3;
        const belly = 0.04 * W * Math.sin(Math.PI * Math.min(1, y / Hw));
        p.setXYZ(i, x + Math.sign(x) * belly * Math.max(0, ez) * Math.abs(2 * x / Lo), y - bowl, z + Math.sign(z) * belly * Math.max(0, ex) * Math.abs(2 * z / Wo));
      }
    }
  }
  for (const [, g] of parts) g.computeVertexNormals();

  const texSize = spec.shared.classTable[cls].texture;
  const { texture, canvas } = canvasTexture(texSize, (ctx, size) => paint(ctx, size, T, { s, Lo, Wo, Hw, t, handles, taped: state === "taped shut", a }));
  const mat = new THREE.MeshStandardMaterial({ name: material, map: texture, roughness: 0.9, metalness: 0, side: THREE.FrontSide });
  const group = new THREE.Group();
  group.name = "cardboard box";
  for (const [name, g] of parts) { const m = new THREE.Mesh(g, mat); m.name = name; group.add(m); }
  return { group, canvas, texSize, named, material, sizes: s, state, frontUV: [a / 2, 0.75], frontMesh: state === "broken down flat" ? "sheet" : "walls", L, W, Lo, Wo, Hw, t, f };
}

// guess 14: tints and art are placeholders. Brown board, tan tape, 25 mm letters on the front. guess 6: no label is placed; the spec gives no place.
function paint(ctx, n, T, { s, Lo, Wo, Hw, t, handles, taped, a }) {
  const tint = { board: "#b0885a", tape: "#d9c08a" };
  const R = ([u0, v0, u1, v1], color) => { ctx.fillStyle = color; ctx.fillRect(u0 * n, v0 * n, (u1 - u0) * n, (v1 - v0) * n); };
  for (const r of [...T.out, ...T.flapOut, T.bottom]) R(r, tint.board);
  for (const r of [...T.in, ...T.flapIn, T.floor]) R(r, "#c49d6e");   // the inside is a little lighter
  // guess 8: corrugation on the edge strip, a wavy line along it
  R(T.edge, "#c9a678");
  ctx.strokeStyle = "#7a5a34"; ctx.lineWidth = Math.max(1, n / 512);
  ctx.beginPath();
  const [e0, ev0, e1, ev1] = T.edge, mid = (ev0 + ev1) / 2 * n, amp = (ev1 - ev0) * n * 0.35;
  for (let x = e0 * n; x <= e1 * n; x += 1) { const y = mid + Math.sin(x / (n / 256)) * amp; x === e0 * n ? ctx.moveTo(x, y) : ctx.lineTo(x, y); }
  ctx.stroke();
  R(T.tape, tint.tape);
  // guess 7: the glued corner joint, printed as a 35 mm band at the back of the right side, inside and out
  const band = (35 / 1000) / (2 * (Lo + Wo));
  const [ru0, rv0, ru1, rv1] = T.out[1];
  R([ru1 - band, rv0, ru1, rv1], "#9c774b"); R([ru1 - band - 0.002, rv0, ru1 - band, rv1], "#6b4e2c");
  // guess 3: handle holes printed dark on the short sides: 90 by 30 mm, centered 70% up
  if (handles) for (const r of [T.out[1], T.out[3], T.in[1], T.in[3]]) {
    const [u0, v0, u1, v1] = r, cu = (u0 + u1) / 2, cv = v0 + (v1 - v0) * 0.7;
    const hw = (90 / 1000) / (2 * (Lo + Wo)) / 2, hh = (30 / 1000) / Hw * (v1 - v0) / 2;
    ctx.fillStyle = "#1b140d"; ctx.beginPath(); ctx.ellipse(cu * n, cv * n, hw * n, hh * n, 0, 0, 7); ctx.fill();
  }
  // guess 13: the bottom's seam and tape, printed
  const [bu0, bv0, bu1, bv1] = T.bottom, bm = (bv0 + bv1) / 2;
  R([bu0, bm - 0.0015, bu1, bm + 0.0015], "#5d4428");
  if (taped) R([bu0, bm - (s["tape width"] / 1000) / Wo * (bv1 - bv0) / 2, bu1, bm + (s["tape width"] / 1000) / Wo * (bv1 - bv0) / 2], tint.tape);
  // 25 mm letters on the front, to judge reading at the class's distance
  ctx.fillStyle = "#3b2a17";
  const pxPerMM = (0.5 * n) / (Hw * 1000);
  ctx.font = `700 ${Math.round(25 * pxPerMM * 1.35)}px sans-serif`;
  const squeeze = (n / (2 * (Lo + Wo) * 1000)) / pxPerMM;   // the wrap has fewer pixels per mm across than up
  ctx.save(); ctx.translate((a / 2) * n, 0.75 * n); ctx.scale(squeeze, 1); upright(ctx, "PROBE", 0, 0); ctx.restore();
}

// Measures the sizes the spec names, from the mesh alone. Inside sizes only exist when the inside is modeled (flaps open).
export function measure(model) {
  const { group, state } = model, out = {};
  if (state === "flaps open") {
    const P = points(group, (o) => o.name === "walls");
    const xs = P.map((q) => Math.abs(q.x)), zs = P.map((q) => Math.abs(q.z));
    out.length = { value: 2 * Math.min(...xs) * 1000, part: "inside" };
    out.width = { value: 2 * Math.min(...zs) * 1000, part: "inside" };
    out.board = { value: (Math.max(...xs) - Math.min(...xs)) * 1000 };
    const floor = Math.min(...P.filter((q) => Math.abs(q.x) < Math.max(...xs) - 1e-6 && q.y > 1e-6).map((q) => q.y));
    out.height = { value: (Math.max(...P.map((q) => q.y)) - floor) * 1000, part: "inside, floor to fold" };
  }
  if (state === "taped shut") {
    const fb = box(group.getObjectByName("flap front"));
    out["flap length"] = { value: (fb.max.z - fb.min.z) * 1000, part: "front flap, from the fold" };
    const tb = box(group.getObjectByName("tape"));
    out["tape width"] = { value: (tb.max.z - tb.min.z) * 1000 };
    const b = box(group);
    out["outside"] = { value: 0, part: `${((b.max.x - b.min.x) * 1000).toFixed(1)} × ${((b.max.z - b.min.z) * 1000).toFixed(1)} × ${((b.max.y - b.min.y) * 1000).toFixed(1)} mm` };
  }
  if (state === "broken down flat") {
    const b = box(group);
    out["flat sheet"] = { value: 0, part: `${((b.max.x - b.min.x) * 1000).toFixed(1)} × ${((b.max.z - b.min.z) * 1000).toFixed(1)} × ${((b.max.y - b.min.y) * 1000).toFixed(1)} mm` };
  }
  return out;
}

// Sizes that can't fit together. Used by the range test.
export function fits(spec, picks) {
  const { sizes: s } = resolve(spec.facts, null, picks);
  const problems = [];
  if (s["tape width"] > s.length) problems.push(`tape (${s["tape width"]} mm) wider than the box is long`);
  if (s.board * 4 >= s.height) problems.push(`the board (${s.board} mm) takes ${s.board * 4} of the ${s.height} mm height in flaps alone`);
  return problems;
}
