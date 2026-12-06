// Probe: cardboard box, second round. Builds every variant, state and one damage from spec.json, and measures them back.
// Built only from the spec, the shared lists and the map's rules. Each "guess N" is explained in report.md.
import { THREE, mm, resolve, points, box, upright, nameParts } from "../tools/probe.js";

export const damages = ["sagged"];   // the one damage this probe builds: it bends every face, so it tests the layout hardest
export const showcase = ["appliance box", "small shipping box"];   // the large one, and the one without handle holes

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const HOLES = ["handle hole length", "handle hole height", "handle hole drop"];
const TAPE_DOWN = 50;    // guess 2: how far the tape runs down a short side, mm. Under the lowest handle hole drop (51), as the holes sit below it.
const STRIP = 35;        // guess 3: the glued strip's width, mm
const SPLIT = 6;         // guess 13: how finely sagging splits a face
const TINT = { board: "#b0885a", inside: "#c49d6e", tape: "#d9c08a", hole: "#1b140d" };   // guess 12

// The texture, in UV terms. The outside of the flat sheet (four panels in a row, flaps above and below) on top,
// the same for the inside under it, then the edge strips, the floor, and a spot kept for broken edges.   guess 10
const OUT = [0.004, 0.552, 0.996, 0.996], IN = [0.004, 0.096, 0.996, 0.540];
const EDGE = { cut: [0.004, 0.072, 0.6, 0.086], fold: [0.004, 0.054, 0.6, 0.068], endCut: [0.004, 0.036, 0.6, 0.050], endFold: [0.004, 0.018, 0.6, 0.032] };
const FLOOR = [0.62, 0.006, 0.84, 0.086], BROKEN = [0.86, 0.006, 0.996, 0.086];

// Every length the build needs, in metres, from the sizes alone.
function dims(s) {
  const t = mm(s.board), L = mm(s.length), W = mm(s.width), H = mm(s.height);
  const Lo = L + 2 * t, Wo = W + 2 * t;                  // the spec: outside is a board more on every wall
  const f = Wo / 2;                                      // the spec: every flap is half the outside width, from its fold
  const Hw = H + 2 * t;                                  // the walls, from the ground to the top fold: the inside height over two bottom layers
  const P = 2 * (Lo + Wo), B = Hw + 2 * f, slot = t;     // the spec: a slot about a board wide between neighboring flaps
  return { t, L, W, H, Lo, Wo, f, Hw, P, B, slot };
}

// Where panel i (0 front, 1 right, 2 back, 3 left) sits on a blank: its wall, or the flap above or below it.
function region(d, blank, i, band) {
  const [u0, v0, u1, v1] = blank, widths = [d.Lo, d.Wo, d.Lo, d.Wo];
  const start = widths.slice(0, i).reduce((a, b) => a + b, 0);
  const inset = band === "panel" ? 0 : d.slot / 2;       // flaps keep the slot between them on the texture too
  const U = (m) => u0 + (u1 - u0) * m / d.P, Vv = (m) => v0 + (v1 - v0) * m / d.B;
  const y = { bottom: [0, d.f], panel: [d.f, d.f + d.Hw], top: [d.f + d.Hw, d.B] }[band];
  return [U(start + inset), Vv(y[0]), U(start + widths[i] - inset), Vv(y[1])];
}

// A four-cornered face, split nu by nv so damage can bend it. Faces the side U × V points to.
function quad(p00, p10, p01, p11, rect, nu = 1, nv = nu) {
  const pos = [], uv = [], idx = [], [u0, v0, u1, v1] = rect;
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
    const a = i / nu, b = j / nv;
    const p = p00.clone().multiplyScalar((1 - a) * (1 - b)).add(p10.clone().multiplyScalar(a * (1 - b))).add(p01.clone().multiplyScalar((1 - a) * b)).add(p11.clone().multiplyScalar(a * b));
    pos.push(p.x, p.y, p.z); uv.push(u0 + (u1 - u0) * a, v0 + (v1 - v0) * b);
  }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
    const k = j * (nu + 1) + i, r = k + nu + 1;
    idx.push(k, k + 1, r + 1, k, r + 1, r);
  }
  return { pos, uv, idx };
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

// The upright box: shut, or with the top flaps open by the angle in the state's name.
function upBox(d, angle, n, add) {
  const { t, L, W, Lo, Wo, f, Hw } = d, open = angle != null;
  const x = Lo / 2, z = Wo / 2;
  const corners = [[V(-x, 0, z), V(x, 0, z)], [V(x, 0, z), V(x, 0, -z)], [V(x, 0, -z), V(-x, 0, -z)], [V(-x, 0, -z), V(-x, 0, z)]];
  const names = ["front", "right", "back", "left"];
  corners.forEach(([a, b], i) => add(`wall ${names[i]}`, [quad(a, b, a.clone().setY(Hw), b.clone().setY(Hw), region(d, OUT, i, "panel"), n)]));
  // The bottom: the two long bottom flaps, which meet under the middle
  add("bottom", [
    quad(V(-x, 0, 0), V(x, 0, 0), V(-x, 0, z), V(x, 0, z), region(d, OUT, 0, "bottom"), n),
    quad(V(x, 0, 0), V(-x, 0, 0), V(x, 0, -z), V(-x, 0, -z), region(d, OUT, 2, "bottom"), n),
  ]);
  if (open) {   // the spec: open, the inside walls, the floor and the board's top edge are modeled
    const y = 2 * t, a = L / 2, b = W / 2;
    const inner = [[V(a, y, b), V(-a, y, b)], [V(a, y, -b), V(a, y, b)], [V(-a, y, -b), V(a, y, -b)], [V(-a, y, b), V(-a, y, -b)]];
    add("inside walls", inner.map(([p, q], i) => quad(p, q, p.clone().setY(Hw), q.clone().setY(Hw), region(d, IN, i, "panel"), n)));
    add("floor", [quad(V(-a, y, b), V(a, y, b), V(-a, y, -b), V(a, y, -b), FLOOR, n)]);
    add("top edge", [
      quad(V(-x, Hw, z), V(x, Hw, z), V(-a, Hw, b), V(a, Hw, b), EDGE.fold),
      quad(V(x, Hw, z), V(x, Hw, -z), V(a, Hw, b), V(a, Hw, -b), EDGE.fold),
      quad(V(x, Hw, -z), V(-x, Hw, -z), V(a, Hw, -b), V(-a, Hw, -b), EDGE.fold),
      quad(V(-x, Hw, -z), V(-x, Hw, z), V(-a, Hw, -b), V(-a, Hw, b), EDGE.fold),
    ]);
  }
  // guess 14: all four walls fold at one height, so shut, the long flaps sit a board up and the short flaps' cut edges show under them.
  // Between those two short flaps, under each long flap, an inside-colored face closes the gap, or the box could be seen through.
  const gap = Lo - 2 * f;
  if (!open && gap > 1e-9) add("closer", [[1, z], [-1, -z]].map(([side, at]) => {
    const [u0, , u1, v1] = region(d, IN, side > 0 ? 0 : 2, "panel");
    return quad(V(-side * gap / 2, Hw, at), V(side * gap / 2, Hw, at), V(-side * gap / 2, Hw + t, at), V(side * gap / 2, Hw + t, at), [u0, v1 - 0.01, u1, v1 - 0.006], n, 1);
  }));
  // The four top flaps. `along` runs across the panel, `out` points away from the middle.
  const flaps = [
    { along: V(1, 0, 0), out: V(0, 0, 1), w: Lo, depth: z }, { along: V(0, 0, -1), out: V(1, 0, 0), w: Wo, depth: x },
    { along: V(-1, 0, 0), out: V(0, 0, -1), w: Lo, depth: z }, { along: V(0, 0, 1), out: V(-1, 0, 0), w: Wo, depth: x },
  ];
  flaps.forEach((fl, i) => {
    const long = i % 2 === 0;
    const [y0, y1] = open || !long ? [Hw, Hw + t] : [Hw + t, Hw + 2 * t];   // the spec: shut, short flaps fold in first and long ones lie over them
    const P = (a, r, y) => fl.along.clone().multiplyScalar(a).addScaledVector(fl.out, r).setY(y);
    const h = fl.w / 2, near = fl.depth, far = fl.depth - f;
    // an edge face along a short side takes its place on the strip from z, so the tape can cross it
    const end = (strip, p, q) => { const u = (v) => strip[0] + (strip[2] - strip[0]) * (v.z + z) / Wo; return [u(p), strip[1], u(q), strip[3]]; };
    const edge = (a0, r0, a1, r1, rect) => { const p = P(a0, r0, y0), q = P(a1, r1, y0); return quad(p, q, P(a0, r0, y1), P(a1, r1, y1), typeof rect === "function" ? rect(p, q) : rect, n, 1); };
    const faces = [
      quad(P(-h, near, y1), P(h, near, y1), P(-h, far, y1), P(h, far, y1), region(d, OUT, i, "top"), n),
      edge(-h, near, h, near, long ? EDGE.fold : (p, q) => end(EDGE.endFold, p, q)),          // the fold
      edge(h, far, -h, far, EDGE.cut),                                                          // the free end
      edge(h, near, h, far, long ? (p, q) => end(EDGE.endCut, p, q) : EDGE.cut),                // the two slot sides
      edge(-h, far, -h, near, long ? (p, q) => end(EDGE.endCut, p, q) : EDGE.cut),
    ];
    let matrix = null;
    if (open) {
      faces.push(quad(P(h, near, y0), P(-h, near, y0), P(h, far, y0), P(-h, far, y0), region(d, IN, i, "top"), n));
      const hinge = P(0, near, Hw), axis = fl.out.clone().cross(V(0, 1, 0)).normalize();   // a turn about this axis lifts the tip and swings it outward
      matrix = new THREE.Matrix4().makeTranslation(hinge.x, hinge.y, hinge.z)
        .multiply(new THREE.Matrix4().makeRotationAxis(axis, -THREE.MathUtils.degToRad(angle)))
        .multiply(new THREE.Matrix4().makeTranslation(-hinge.x, -hinge.y, -hinge.z));
    }
    add(`flap ${names[i]}`, faces, matrix);
  });
}

// Broken down flat: the glued tube pressed flat, two boards thick. The top face shows front and right, the underside back and left.  guess 5, 6
function flatSheet(d, add) {
  const { t, H, Lo, Wo, f, slot } = d;
  const x0 = -(Lo + Wo) / 2, x1 = -x0, h = H / 2;        // guess 4: "the height" up the flat sheet is the size called height
  const layers = [
    { name: "front", y: [t, 2 * t], up: true, cells: [{ i: 0, x: [x0, x0 + Lo] }, { i: 1, x: [x0 + Lo, x1] }] },
    { name: "back", y: [0, t], up: false, cells: [{ i: 2, x: [x0 + Wo, x1] }, { i: 3, x: [x0, x0 + Wo] }] },
  ];
  // a level face over x and z; its "top of the sheet" is toward -z. Facing down, u runs toward -x.
  const level = (up, y, [a, b], [za, zb], rect) => up
    ? quad(V(a, y, zb), V(b, y, zb), V(a, y, za), V(b, y, za), rect)
    : quad(V(b, y, zb), V(a, y, zb), V(b, y, za), V(a, y, za), rect);
  const sideX = (X, face, [ya, yb], [za, zb], rect) => { const [p, q] = face < 0 ? [za, zb] : [zb, za]; return quad(V(X, ya, p), V(X, ya, q), V(X, yb, p), V(X, yb, q), rect); };
  const sideZ = (Z, face, [ya, yb], [a, b], rect) => { const [p, q] = face > 0 ? [a, b] : [b, a]; return quad(V(p, ya, Z), V(q, ya, Z), V(p, yb, Z), V(q, yb, Z), rect); };
  for (const layer of layers) {
    const face = layer.up ? layer.y[1] : layer.y[0], hidden = layer.up ? layer.y[0] : layer.y[1];
    const edges = [sideX(x0, -1, layer.y, [-h, h], EDGE.fold), sideX(x1, 1, layer.y, [-h, h], EDGE.fold)];
    for (const c of layer.cells) {
      add(`sheet ${["front", "right", "back", "left"][c.i]}`, [level(layer.up, face, c.x, [-h, h], region(d, OUT, c.i, "panel"))]);
      for (const [band, z, dir] of [["top", [-h - f, -h], -1], ["bottom", [h, h + f], 1]]) {
        const x = [c.x[0] + slot / 2, c.x[1] - slot / 2];
        add(`sheet ${band} flap ${c.i}`, [
          level(layer.up, face, x, z, region(d, OUT, c.i, band)),
          level(!layer.up, hidden, x, z, region(d, IN, c.i, band)),   // the other side of the flap: seen only through a slot
        ]);
        edges.push(sideX(x[0], -1, layer.y, z, EDGE.cut), sideX(x[1], 1, layer.y, z, EDGE.cut), sideZ(dir * (h + f), dir, layer.y, x, EDGE.cut));
      }
    }
    // the bottom of each slot
    const folds = [x0, layer.cells[0].i === 0 ? x0 + Lo : x0 + Wo, x1];
    for (const dir of [-1, 1]) folds.forEach((fx, k) => edges.push(sideZ(dir * h, dir, layer.y, [k === 0 ? fx : fx - slot / 2, k === 2 ? fx : fx + slot / 2], EDGE.cut)));
    add(`sheet edges ${layer.name}`, edges);
  }
}

function buildModel(spec, { variant, state, damage = null, sizes: picks = {}, picks: chosen = {}, switches: flipped = {} }) {
  const facts = spec.facts;
  const r = resolve(facts, variant, picks, { picks: chosen, switches: flipped }), s = r.sizes;
  state ??= r.states[0];
  const cls = spec.classes[variant]?.class ?? "medium";
  const d = dims(s);
  const angle = state.match(/open at (\d+) degrees/)?.[1];   // the spec: the angle is in the state's name, from shut
  const flat = state === "broken down flat";
  const holes = r.switches.includes("handle holes") && s["handle hole drop"] + s["handle hole height"] <= s.height;   // guess 7: "very low" is where the hole would reach past the floor
  const tape = r.switches.includes("tape");
  const taped = { top: tape && state === "taped shut", bottom: tape && !flat };   // guess 8: a flat sheet has no tape left on it
  const n = damage ? SPLIT : 1;

  const parts = [];
  const add = (name, faces, matrix) => parts.push([name, geometry(faces, matrix)]);
  if (flat) flatSheet(d, add);
  else upBox(d, angle == null ? null : Number(angle), n, add);

  // guess 13: sagged, from wet. The spec says the top bows in and the sides belly out; how far is a guess: 8% and 4% of the width.
  if (damage === "sagged") {
    const top = d.Hw + 2 * d.t;
    for (const [, g] of parts) {
      const p = g.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
        const ex = 1 - (2 * x / d.Lo) ** 2, ez = 1 - (2 * z / d.Wo) ** 2, hy = Math.max(0, Math.min(1, y / top));
        const bowl = 0.08 * d.W * Math.max(0, ex) * Math.max(0, ez) * hy ** 3;
        const belly = 0.04 * d.W * Math.sin(Math.PI * Math.min(1, y / d.Hw));
        p.setXYZ(i, x + Math.sign(x) * belly * Math.max(0, ez) * Math.abs(2 * x / d.Lo), y - bowl, z + Math.sign(z) * belly * Math.max(0, ex) * Math.abs(2 * z / d.Wo));
      }
    }
  }
  for (const [, g] of parts) g.computeVertexNormals();

  const texSize = spec.shared.classTable[cls].texture;
  const canvas = sheetCanvas(texSize, (ctx) => paint(ctx, texSize, d, s, { holes, taped }));
  const normals = sheetCanvas(texSize, (ctx) => paintFolds(ctx, texSize, d));
  const map = new THREE.CanvasTexture(canvas), normalMap = new THREE.CanvasTexture(normals);
  map.colorSpace = THREE.SRGBColorSpace; normalMap.colorSpace = THREE.NoColorSpace; map.anisotropy = normalMap.anisotropy = 4;
  const mat = new THREE.MeshStandardMaterial({ name: r.material, map, normalMap, roughness: 0.9, metalness: 0 });
  const group = new THREE.Group();
  group.name = "cardboard box";
  for (const [name, g] of parts) { const m = new THREE.Mesh(g, mat); m.name = name; group.add(m); }

  // The sizes this model should have: the spec's, plus the sums its prose gives for this state.
  const sizes = { ...s };
  if (!holes) for (const k of HOLES) delete sizes[k];
  const t = s.board, Lo = s.length + 2 * t, Wo = s.width + 2 * t;
  if (state === "taped shut") Object.assign(sizes, { "flap length": Wo / 2, "outside length": Lo, "outside width": Wo, "outside height": s.height + 4 * t });
  if (flat) Object.assign(sizes, { "flat across": Lo + Wo, "flat up": s.height + Wo, "flat thickness": 2 * t });

  const front = region(d, OUT, 0, "panel");
  return { group, canvas, texSize, named: [], material: r.material, sizes, state, holes, taped, frontUV: [(front[0] + front[2]) / 2, (front[1] + front[3]) / 2], frontMesh: flat ? "sheet front" : "wall front" };
}

// A canvas drawn in UV terms: y = v * size, v = 0 at the bottom.
function sheetCanvas(size, draw) {
  const c = document.createElement("canvas");
  c.width = c.height = size;
  const ctx = c.getContext("2d", { willReadFrequently: true });
  ctx.translate(0, size); ctx.scale(1, -1);
  draw(ctx);
  return c;
}

const fill = (ctx, n, [u0, v0, u1, v1], color) => { ctx.fillStyle = color; ctx.fillRect(u0 * n, v0 * n, (u1 - u0) * n, (v1 - v0) * n); };

// Draws in a face's own millimetres: (0, 0) at the region's lower left, on a face w by h mm.
function onFace(ctx, n, [u0, v0, u1, v1], w, h, draw) {
  ctx.save();
  ctx.beginPath(); ctx.rect(u0 * n, v0 * n, (u1 - u0) * n, (v1 - v0) * n); ctx.clip();
  ctx.translate(u0 * n, v0 * n); ctx.scale((u1 - u0) * n / w, (v1 - v0) * n / h);
  draw(ctx);
  ctx.restore();
}

function paint(ctx, n, d, s, { holes, taped }) {
  const k = 1000, Lo = d.Lo * k, Wo = d.Wo * k, Hw = d.Hw * k, L = d.L * k, W = d.W * k, H = d.H * k, f = d.f * k;
  const tw = s["tape width"];
  ctx.fillStyle = TINT.board; ctx.fillRect(0, 0, n, n);
  fill(ctx, n, [IN[0], IN[1], IN[2], IN[3]], TINT.inside); fill(ctx, n, FLOOR, TINT.inside);
  // the glued strip, guess 3: printed on the right wall at its back edge, outside and inside
  const strip = (rect, w, h, atEnd) => onFace(ctx, n, rect, w, h, () => {
    ctx.fillStyle = "#8f6b42"; ctx.fillRect(atEnd ? w - STRIP : 0, 0, STRIP, h);
    ctx.fillStyle = "#5d4428"; ctx.fillRect(atEnd ? w - STRIP - 4 : STRIP, 0, 4, h);
  });
  strip(region(d, OUT, 1, "panel"), Wo, Hw, true);
  strip(region(d, IN, 1, "panel"), W, H, false);
  // handle holes: the spec's rounded slot, centered across each short side, printed dark on both faces of the wall.  guess 1: fully round ends
  if (holes) for (const i of [1, 3]) for (const [blank, w, h] of [[OUT, Wo, Hw], [IN, W, H]]) onFace(ctx, n, region(d, blank, i, "panel"), w, h, () => {
    const hl = s["handle hole length"], hh = s["handle hole height"], drop = s["handle hole drop"];
    ctx.fillStyle = TINT.hole; ctx.beginPath(); ctx.roundRect((w - hl) / 2, h - drop - hh, hl, hh, hh / 2); ctx.fill();
  });
  // the main label, centered on the front long side, upright.  guess 11: its size and art
  onFace(ctx, n, region(d, OUT, 0, "panel"), Lo, Hw, () => {
    const w = Math.min(200, Lo * 0.8), h = Math.min(100, Hw * 0.6);
    ctx.strokeStyle = "#3b2a17"; ctx.lineWidth = 4; ctx.strokeRect((Lo - w) / 2, (Hw - h) / 2, w, h);
    ctx.fillStyle = "#3b2a17"; ctx.font = "700 34px sans-serif";   // capitals about 25 mm tall
    upright(ctx, "PROBE", Lo / 2, Hw / 2);
  });
  // the edge strips. Corrugation: a wavy line on every cut edge; folds stay plain.  guess 9: the wave's size
  const wave = ([u0, v0, u1, v1]) => {
    const mid = (v0 + v1) / 2 * n, amp = (v1 - v0) * n * 0.32;
    ctx.strokeStyle = "#6e5030"; ctx.lineWidth = Math.max(1.5, n / 512);
    ctx.beginPath();
    for (let x = u0 * n; x <= u1 * n; x += 0.5) { const y = mid + Math.sin((x - u0 * n) / (n / 1024) / 1.6) * amp; x === u0 * n ? ctx.moveTo(x, y) : ctx.lineTo(x, y); }
    ctx.stroke();
  };
  for (const [name, rect] of Object.entries(EDGE)) {
    const cut = name.endsWith("Cut") || name === "cut";
    fill(ctx, n, rect, cut ? "#c9a678" : "#a68055");
    if (cut) wave(rect);
  }
  // the tape, drawn in the texture: along the seam of the long flaps and down each short side, top and bottom
  if (taped.top) {
    for (const i of [0, 2]) onFace(ctx, n, region(d, OUT, i, "top"), Lo, f, () => { ctx.fillStyle = TINT.tape; ctx.fillRect(-5, f - tw / 2, Lo + 10, tw / 2 + 5); });
    for (const rect of [EDGE.endCut, EDGE.endFold]) onFace(ctx, n, rect, Wo, 10, () => { ctx.fillStyle = TINT.tape; ctx.fillRect((Wo - tw) / 2, -5, tw, 20); });
    for (const i of [1, 3]) onFace(ctx, n, region(d, OUT, i, "panel"), Wo, Hw, () => { ctx.fillStyle = TINT.tape; ctx.fillRect((Wo - tw) / 2, Hw - TAPE_DOWN, tw, TAPE_DOWN + 5); });
  }
  if (taped.bottom) {
    for (const i of [0, 2]) onFace(ctx, n, region(d, OUT, i, "bottom"), Lo, f, () => { ctx.fillStyle = TINT.tape; ctx.fillRect(-5, -5, Lo + 10, tw / 2 + 5); });
    for (const i of [1, 3]) onFace(ctx, n, region(d, OUT, i, "panel"), Wo, Hw, () => { ctx.fillStyle = TINT.tape; ctx.fillRect((Wo - tw) / 2, -5, tw, TAPE_DOWN + 5); });
  }
  // the floor: where the two short bottom flaps end, inside
  onFace(ctx, n, FLOOR, L, W, () => {
    ctx.fillStyle = "#7a5a34";
    for (const x of [L / 2 - (L - W) / 2, L / 2 + (L - W) / 2]) ctx.fillRect(x - 2, 0, 4, W);
  });
  fill(ctx, n, BROKEN, "#d8bd92");   // kept for broken edges, as the map asks. Nothing uses it yet.
}

// The normal map: flat, with a shallow groove along every fold line of the sheet.
function paintFolds(ctx, n, d) {
  ctx.fillStyle = "rgb(128,128,255)"; ctx.fillRect(0, 0, n, n);
  const g = 2 * n / 1024, tilt = 0.5, z = Math.sqrt(1 - tilt * tilt);
  const color = (x, y) => `rgb(${Math.round((x + 1) * 127.5)},${Math.round((y + 1) * 127.5)},${Math.round((z + 1) * 127.5)})`;
  for (const blank of [OUT, IN]) {
    const [u0, , u1] = blank;
    const panel = region(d, blank, 0, "panel");
    for (const v of [panel[1] * n, panel[3] * n]) {   // where each flap meets its panel
      ctx.fillStyle = color(0, tilt); ctx.fillRect(u0 * n, v - g, (u1 - u0) * n, g);
      ctx.fillStyle = color(0, -tilt); ctx.fillRect(u0 * n, v, (u1 - u0) * n, g);
    }
    for (let i = 0; i <= 4; i++) {                    // between neighboring panels
      const u = (i < 4 ? region(d, blank, i, "panel")[0] : u1) * n;
      ctx.fillStyle = color(tilt, 0); ctx.fillRect(u - g, panel[1] * n, g, (panel[3] - panel[1]) * n);
      ctx.fillStyle = color(-tilt, 0); ctx.fillRect(u, panel[1] * n, g, (panel[3] - panel[1]) * n);
    }
  }
}

// ---------- Measuring ----------

const extent = (group, test) => {
  const P = points(group, (o) => test(o.name));
  const span = (k) => (Math.max(...P.map((q) => q[k])) - Math.min(...P.map((q) => q[k]))) * 1000;
  return { x: span("x"), y: span("y"), z: span("z"), P };
};

// Reads what is printed on the right wall back from the texture, using that wall's own UVs to turn pixels into millimetres.
function printed(model) {
  const { group, canvas, texSize: n } = model, mesh = group.getObjectByName("wall right");
  const uv = mesh.geometry.attributes.uv, p = mesh.geometry.attributes.position;
  const all = (a, get) => Array.from({ length: a.count }, (_, i) => a[get](i));
  const us = all(uv, "getX"), vs = all(uv, "getY");
  const [u0, u1, v0, v1] = [Math.min(...us), Math.max(...us), Math.min(...vs), Math.max(...vs)];
  const wide = (Math.max(...all(p, "getZ")) - Math.min(...all(p, "getZ"))) * 1000, tall = (Math.max(...all(p, "getY")) - Math.min(...all(p, "getY"))) * 1000;
  const perU = wide / ((u1 - u0) * n), perV = tall / ((v1 - v0) * n);   // mm per pixel
  const ctx = canvas.getContext("2d");
  const lum = (hex) => { const v = parseInt(hex.slice(1), 16); return 0.3 * (v >> 16) + 0.6 * ((v >> 8) & 255) + 0.1 * (v & 255); };
  const cover = (data, color) => {
    const bg = lum(TINT.board), fg = lum(color), out = [];
    for (let i = 0; i < data.length; i += 4) out.push(Math.max(0, Math.min(1, (0.3 * data[i] + 0.6 * data[i + 1] + 0.1 * data[i + 2] - bg) / (fg - bg))));
    return out;
  };
  const mid = (u0 + u1) / 2 * n, topRow = (1 - v1) * n, bottomRow = (1 - v0) * n;
  return {
    // how much of one pixel row, `down` mm under the wall's top edge, is the color
    across(down, color) {
      const half = (wide / 2 - 40) / perU, x = Math.floor(mid - half);
      return cover(ctx.getImageData(x, Math.floor(topRow + down / perV), Math.ceil(2 * half), 1).data, color).reduce((a, b) => a + b, 0) * perU;
    },
    // the color down the middle column, between two depths: how tall it is, and how far under the top edge it starts
    down(from, to, color) {
      const y = Math.floor(topRow + from / perV), rows = Math.ceil((to - from) / perV);
      const c = cover(ctx.getImageData(Math.floor(mid), y, 1, rows).data, color);
      const sum = c.reduce((a, b) => a + b, 0), centre = c.reduce((a, v, i) => a + v * (y + i + 0.5), 0) / sum;
      return { height: sum * perV, top: (centre - topRow) * perV - (sum * perV) / 2 };
    },
    tall: (bottomRow - topRow) * perV,
  };
}

// Measures the sizes back from the mesh, and the printed ones from the texture. Inside sizes only exist when the inside is modeled (flaps open).
export function measure(model) {
  const { group, state, sizes: want } = model, out = {};
  if (state === "broken down flat") {
    const b = extent(group, () => true);
    out["flat across"] = { value: b.x }; out["flat up"] = { value: b.z }; out["flat thickness"] = { value: b.y };
    out["flat sheet"] = { value: 0, part: `${b.x.toFixed(1)} × ${b.z.toFixed(1)} × ${b.y.toFixed(1)} mm` };
    return out;
  }
  const walls = extent(group, (n) => n.startsWith("wall "));
  const wall = printed(model);
  if (state === "taped shut") {
    const b = extent(group, () => true);
    out["outside length"] = { value: b.x }; out["outside width"] = { value: b.z }; out["outside height"] = { value: b.y };
    out["flap length"] = { value: extent(group, (n) => n === "flap front").z, part: "front flap, from the fold" };
    const gap = (a, b2, k) => (Math.min(...extent(group, (n) => n === a).P.map((q) => q[k])) - Math.max(...extent(group, (n) => n === b2).P.map((q) => q[k]))) * 1000;
    out["gaps"] = { value: 0, part: `long flaps ${gap("flap front", "flap back", "z").toFixed(1)} mm apart on the seam, short flaps ${gap("flap right", "flap left", "x").toFixed(1)} mm apart under them` };
  } else {
    const inside = extent(group, (n) => n === "inside walls");
    out.length = { value: inside.x, part: "inside" };
    out.width = { value: inside.z, part: "inside" };
    out.height = { value: inside.y, part: "inside, floor to fold" };
    out.board = { value: (walls.x - inside.x) / 2 };
    // the angle of the open front flap from shut: its outer face runs from the fold (vertex 0) to the free end (vertex 2)
    const p = group.getObjectByName("flap front").geometry.attributes.position;
    const angle = Math.atan2(p.getY(2) - p.getY(0), -(p.getZ(2) - p.getZ(0))) * 180 / Math.PI;
    out["flap angle"] = { value: 0, part: `${angle.toFixed(1)} degrees from shut` };
  }
  if (model.taped.top) out["tape width"] = { value: wall.across(TAPE_DOWN / 2, TINT.tape), part: "from the texture, down the right side at the top" };
  else if (model.taped.bottom) out["tape width"] = { value: wall.across(wall.tall - TAPE_DOWN / 2, TINT.tape), part: "from the texture, up the right side at the bottom" };
  if (model.holes) {
    const drop = want["handle hole drop"], h = want["handle hole height"];
    const col = wall.down(TAPE_DOWN + 5, drop + h + 20, TINT.hole);
    out["handle hole length"] = { value: wall.across(drop + h / 2, TINT.hole), part: "from the texture, right side" };
    out["handle hole height"] = { value: col.height, part: "from the texture" };
    out["handle hole drop"] = { value: col.top, part: "from the texture, from the top fold" };
  }
  return out;
}

// Sizes that can't fit together. Used by the range test. A very low box leaves its holes out, as the spec says, so that is no problem.
export function fits(spec, picks) {
  const { sizes: s, switches } = resolve(spec.facts, null, picks);
  const problems = [];
  const holes = switches.includes("handle holes") && s["handle hole drop"] + s["handle hole height"] <= s.height;
  if (holes && s["handle hole length"] > s.width) problems.push(`the handle hole (${s["handle hole length"]} mm) is longer than the short side is wide inside (${s.width} mm)`);
  if (s["tape width"] > s.width) problems.push(`tape (${s["tape width"]} mm) wider than the short side`);
  return problems;
}

// Named parts: the box is one folded sheet, so its walls, flaps, bottom and floor are the body. The board's cut edges are the
// corrugated edges. The tape, the handle holes and the glued corner joint are drawn in the texture.
const PART_OF = (n) => (/edge/.test(n) ? "corrugated edges" : "body");

export function build(spec, options) {
  const model = buildModel(spec, options);
  nameParts(model.group, PART_OF);
  return model;
}
