/* Curvature-based edge wear: curvature measured on a dense box, ray cast into the low poly's texture, and turned into wear. */
import * as THREE from "three";
import { makeBooth } from "../../app/booth.js";
import { encode, raster, spread } from "../../examples/lib/b07-bake.js";
import { clamp, mix, smooth } from "../../examples/lib/b07-math.js";
import { canvasOf, inBands, lowGeometry, makeScene, mikkShader, num, once, stitch, texture, work } from "../../examples/lib/b07-view.js";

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

// A square texture, centered, never stretched. Pixels stay sharp when it is drawn larger than it is.
function sheet(x, w, h, canvas) {
  const s = Math.min(w, h), k = x.getTransform().a;
  x.imageSmoothingEnabled = s * k < canvas.width;
  x.imageSmoothingQuality = "high";
  x.drawImage(canvas, (w - s) / 2, (h - s) / 2, s, s);
  return [(w - s) / 2, (h - s) / 2, s];
}

const percent = (v) => `${Math.round(v * 100)}%`;
export default {
  title: "Curvature-based edge wear",
  intro: "How sharply the surface bends, measured on an invented steel box and baked into its texture. White is a sharp outward edge, gray is flat, black is a groove, and that map decides where the paint comes off.",
  about: "Wear looks right where a surface really gets rubbed: outward edges and corners. Measuring how sharply the surface bends gives a map of those places, so wear can be placed automatically. The map knows only shape, so it can also wear an edge nothing touches and miss a flat part that hands would.",
  notes: `Curvature was measured at every point of a dense version of the box, from the angles between neighboring normals, then ray cast to the low poly. Pure white means an average curvature of ${FULL} per meter or more: an edge rounded to about 4 mm, or a corner to about 8 mm.`,
  tools: [
    { key: "wear", label: "Wear", type: "slider", min: 0, max: 1, step: 0.01, value: 0.55, format: percent },
    { key: "breakup", label: "Noise mixed in", type: "slider", min: 0, max: 1, step: 0.05, value: 0.5, format: percent },
    { key: "place", label: "Wear placed by", type: "choice", value: "curvature", options: [["curvature", "Curvature"], ["noise", "Noise alone"]] },
  ],
  async start(state, kit) {
    const src = await source(), out = blank();
    let share = compose(src, out, state), queued = 0;
    const { list, canvas, put } = buildScenes(makeBooth(), src, out);
    const view = (i) => (c, look) => list[i].draw(c, look), flat = (c) => (x, w, h) => { sheet(x, w, h, c); };
    const placed = () => (state.place === "noise" ? "same area placed by noise" : "placed by curvature");
    return {
      look: { yaw: 0.55, pitch: 0.42 }, lo: -0.1, hi: 1.1,
      windows: [
        { label: "Curvature", lines: "The curvature map, on the box", draw: view(0) },
        { label: "Wear mask", lines: () => `${(share * 100).toFixed(1)}% bare, ${placed()}`, draw: view(1) },
        { label: "Result", lines: `${num(src.low.count)} triangles, one texture set`, draw: view(2) },
      ],
      maps: [
        { label: "Curvature map", lines: `${W} × ${W}, the whole texture`, draw: flat(canvas.map) },
        { label: "Wear mask", lines: "White: bare metal", draw: flat(canvas.mask) },
        { label: "Color map", lines: "Paint, primer and metal", draw: flat(canvas.color) },
      ],
      numbers: () => [["Surface bare", `${(share * 100).toFixed(1)}%`], ["Points measured", num(src.points)], ["Triangles measured", num(src.highTris)], ["Triangles on screen", num(src.low.count)]],
      update() { queued ||= requestAnimationFrame(() => { queued = 0; share = compose(src, out, state); put(); kit.refresh(); }); },
    };
  },
};
