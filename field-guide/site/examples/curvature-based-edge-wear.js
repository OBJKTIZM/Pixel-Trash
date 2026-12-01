/* Curvature-based edge wear: curvature measured on a dense box, ray cast into the low poly's texture, and turned into wear. */
import * as THREE from "three";
import { mountCard } from "../lesson.js";
import { el, makeBooth, makeTiles } from "./lib/pilotb-booth.js";
import { encode, raster, spread } from "./lib/b07-bake.js";
import { clamp, mix, smooth } from "./lib/b07-math.js";
import { STYLE, canvasOf, inBands, lowGeometry, makeScene, mikkShader, num, once, stitch, texture, tile, turner, work } from "./lib/b07-view.js";

const W = 1024, CAGE = 0.006, FULL = 120;                    // FULL: curvature shown as pure white, in 1 / metre

const source = once(async () => {
  const [{ high, tree, value }, low] = await Promise.all([work("high", { shape: "ammo", step: 0.0016, curve: 2 }), work("low", { shape: "ammoBoxLow", size: W })]);
  const [parts, fields] = await Promise.all([inBands("normals", W, { low, high, tree, value, cage: CAGE }, 3), inBands("paint", W, { name: "boxFields", low }, 3)]);
  const r = raster(low, W), state = stitch(parts.map((p) => p.state), Uint8Array), curve = stitch(parts.map((p) => p.value), Float32Array), noise = stitch(fields, Uint8ClampedArray);
  const on = new Uint8Array(W * W); for (let o = 0; o < W * W; o++) on[o] = r.tri[o] >= 0 ? 1 : 0;
  const normal = canvasOf(encode(low, r, stitch(parts.map((p) => p.normal), Float32Array), state, low.tan), W);
  spread(curve, 1, on, W, 3);
  // Wear places: noise alone, in order, so it can be matched to the same covered area.
  const seen = []; for (let o = 0; o < W * W; o++) if (state[o] === 2) seen.push(o);
  const noisy = (o) => noise[o * 4] / 255 + (noise[o * 4 + 1] / 255 - 0.5) * 0.35;
  const sorted = Float32Array.from(seen, noisy).sort();
  return { highTris: high.index.length / 3, points: high.pos.length / 3, low, curve, noise, on, normal, seen, sorted, noisy };
});

const PAINT = [0.235, 0.255, 0.14], PRIMER = [0.3, 0.15, 0.09], STEEL = [0.6, 0.59, 0.57], YELLOW = [0.68, 0.53, 0.14];
/* Fills the four pictures from the curvature map and the two sliders. Returns the share of the surface worn to metal. */
function compose(src, out, { wear, breakup, place }) {
  const { curve, noise, on, seen, sorted, noisy } = src, n = W * W, value = out.value ||= new Float32Array(n);
  const cut = 1.02 - wear * 0.92;
  const atEdge = (o) => smooth(0.12, 0.85, curve[o] / FULL);
  for (let o = 0; o < n; o++) value[o] = on[o] ? atEdge(o) * (1 - 0.2 * breakup) + (noisy(o) - 0.5) * 1.5 * breakup - cut : -9;
  let worn = 0;
  for (const o of seen) if (value[o] > 0) worn++;
  const share = worn / seen.length;
  if (place === "noise") {
    const q = sorted[Math.min(sorted.length - 1, Math.floor((1 - share) * sorted.length))] + (share ? 0 : 1);
    for (let o = 0; o < n; o++) if (on[o]) value[o] = (noisy(o) - q) * 1.2;
  }
  const { color, orm, map, mask } = out;
  for (let o = 0; o < n; o++) {
    const q = o * 4, big = noise[q] / 255, fine = noise[q + 1] / 255, grime = noise[q + 2] / 255;
    if (!on[o]) { color.data[q + 3] = orm.data[q + 3] = map.data[q + 3] = mask.data[q + 3] = 255; map.data[q] = map.data[q + 1] = map.data[q + 2] = 128; continue; }
    const bare = smooth(0, 0.07, value[o]), under = smooth(-0.1, -0.03, value[o]), cavity = smooth(0.08, 0.7, -curve[o] / FULL);
    let c = PAINT.map((v) => v * (0.82 + 0.3 * big + 0.12 * (fine - 0.5)));
    c = mix(c, YELLOW.map((v) => v * (0.75 + 0.3 * big)), (noise[q + 3] / 255) * 0.9);
    c = mix(c, [0.2, 0.17, 0.125], clamp(smooth(0.5, 0.85, grime) * 0.55 + cavity * 0.6));
    c = mix(c, PRIMER.map((v) => v * (0.8 + 0.4 * fine)), under);
    c = mix(c, STEEL.map((v) => v * (0.8 + 0.3 * fine)), bare);
    for (let k = 0; k < 3; k++) color.data[q + k] = c[k] * 255;
    orm.data[q] = 255; orm.data[q + 1] = 255 * ((0.52 + 0.2 * (grime - 0.5) + 0.12 * cavity) * (1 - bare) + (0.3 + 0.25 * fine) * bare); orm.data[q + 2] = 255 * bare;
    const g = 255 * clamp(0.5 + curve[o] / FULL / 2);
    map.data[q] = map.data[q + 1] = map.data[q + 2] = g;
    mask.data[q] = mask.data[q + 1] = mask.data[q + 2] = 255 * bare;
    color.data[q + 3] = orm.data[q + 3] = map.data[q + 3] = mask.data[q + 3] = 255;
  }
  return share;
}
const blank = () => Object.fromEntries(["color", "orm", "map", "mask"].map((k) => [k, new ImageData(W, W)]));
const DEFAULT = { wear: 0.55, breakup: 0.5, place: "curvature" };

function buildScenes(booth, src, out) {
  const g = lowGeometry(src.low), canvas = {}, tex = {};
  for (const k of ["color", "orm", "map", "mask"]) { canvas[k] = canvasOf(out[k], W); tex[k] = texture(canvas[k], k !== "orm"); }
  const normalMap = texture(src.normal);
  const flat = (map) => new THREE.MeshBasicMaterial({ map, toneMapped: false });
  const materials = [flat(tex.map), flat(tex.mask), mikkShader(new THREE.MeshStandardMaterial({ map: tex.color, normalMap, roughnessMap: tex.orm, metalnessMap: tex.orm, roughness: 1, metalness: 1 }))];
  const list = materials.map((m, i) => {
    const mesh = new THREE.Mesh(g, m);
    mesh.castShadow = mesh.receiveShadow = i === 2;
    return makeScene(booth, mesh, { span: 0.26, patch: [0.42, 0.25], shadow: i === 2 ? 0.55 : 0.2, floor: i === 2 ? 0xb3aea6 : 0x6f7377, frame: { target: [0, 0.105, 0], reach: 0.175, rise: 0.14 }, envPower: 0.8 });
  });
  return { list, canvas, put() { for (const k of ["color", "orm", "map", "mask"]) { canvas[k].getContext("2d").putImageData(out[k], 0, 0); tex[k].needsUpdate = true; } } };
}

const lesson = {
  id: "curvature-based-edge-wear",
  title: "Curvature-based edge wear",
  intro: "How sharply the surface bends, measured on an invented steel box and baked into its texture. White is a sharp outward edge, gray is flat, black is a groove. That map decides where the paint comes off.",
  look: "Move the wear slider: what goes first, and what never goes? Then place the same amount of wear by noise alone. Which box looks like it was carried around? Look for a place where the curvature map gets it wrong: an edge nothing could rub against, or a flat part hands would touch.",
  controls: [
    { key: "wear", label: "Wear", type: "range", min: 0, max: 1, step: 0.01, value: DEFAULT.wear, format: (v) => `${Math.round(v * 100)}%` },
    { key: "breakup", label: "Noise mixed in", type: "range", min: 0, max: 1, step: 0.05, value: DEFAULT.breakup, format: (v) => `${Math.round(v * 100)}%` },
    { key: "place", label: "Wear placed by", type: "choice", value: "curvature", options: [["curvature", "Curvature"], ["noise", "Noise alone"]] },
  ],
  async body(root, { state }) {
    const src = await source(), out = blank();
    let share = compose(src, out, state);
    const booth = makeBooth(), { list, canvas, put } = buildScenes(booth, src, out), look = { yaw: 0.55, pitch: 0.42, angle: 0 };
    const tiles = [tile("Curvature", "Measured on the surface"), tile("Wear mask"), tile("Result")];
    canvas.map.style.cssText = "object-fit:contain";
    const grid = el("div", { className: "b7-tiles b7w" }, el("figure", {}, canvas.map, el("figcaption", {}, el("b", { textContent: "Curvature map" }), el("span", { textContent: `${W} × ${W}, the whole texture` }))), ...tiles.map((t) => t.fig));
    grid.style.cssText = "--n:4;--m:2;--hm:170px;--h:clamp(220px,49vh,540px)";
    const facts = el("div", { className: "pt-card" });
    root.append(el("style", { textContent: STYLE + "@media(min-width:900px){.b7-tiles.b7w{grid-template-columns:1fr 1fr 1fr 1.5fr}}" }), el("div", { className: "b7" }, grid, facts));
    const say = () => {
      tiles[0].say("The same map, on the box");
      tiles[1].say(`${(share * 100).toFixed(1)}% of the surface bare`, state.place === "noise" ? "Same area, placed by noise" : "Placed by curvature");
      tiles[2].say(`${num(src.low.count)} triangles, one texture set`);
    };
    facts.append(el("p", { style: "margin:0;max-width:none", textContent: `Curvature was measured at ${num(src.points)} points of a ${num(src.highTris)}-triangle version, from the angles between neighboring normals, then ray cast to the low poly. Pure white means an average curvature of ${FULL} per metre or more: an edge rounded to about 4 mm, or a corner to about 8 mm.` }));
    say();
    const run = makeTiles(grid, tiles.map((t, i) => ({ canvas: t.canvas, draw: (c) => list[i].draw(c, look) })), { turn: turner(look) });
    let queued = 0;
    return {
      update() {
        if (queued) return;
        queued = requestAnimationFrame(() => { queued = 0; share = compose(src, out, state); put(); say(); run.schedule(); });
      },
      dispose() { cancelAnimationFrame(queued); run.dispose(); for (const s of list) s.free(); booth.free(); },
    };
  },
};

let still = null;
async function makeStill() {
  const src = await source(), out = blank();
  compose(src, out, DEFAULT);
  const booth = makeBooth(), { list } = buildScenes(booth, src, out), sheet = el("canvas", { width: 640, height: 400 });
  list[0].draw(sheet, { yaw: 0.55, pitch: 0.42 }, 320, 400, 0, 0);
  list[2].draw(sheet, { yaw: 0.55, pitch: 0.42 }, 320, 400, 320, 0);
  for (const s of list) s.free();
  booth.free();
  return sheet.toDataURL("image/png");
}
export async function mount(stage) {
  still ??= makeStill();
  mountCard(stage, await still, lesson);
}
