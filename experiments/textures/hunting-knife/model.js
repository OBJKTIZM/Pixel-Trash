import { build } from "/experiments/textures/kit/knives.js";

export const steps = ["lowest"];
export const ages = [0, 0.5, 1];

// The shape is experiments/tiers/hunting-knife-family's, unchanged. The story is the hand-painted hunting knife's.
const spacer = (from, to, material, colour) => ({ area: [[from, -40], [to, -40], [to, 40], [from, 40]], material, colour, border: 0.3 });
export const knife = {
  name: "hunting knife", texture: [512, 256], seed: 16, lived: "outdoors",
  blade: {
    spine: [[-2, -10], [4, -12], [70, -12.6], [84, -9.6, 1], [98, -5.6], [129, -2.2]],
    edge: [[-2, 10], [4, 13.4], [86, 14.4], [100, 12.8, 1], [112, 9.8], [122, 4.6, 1], [129, -2.2]],
    thick: [4, 2.6],
    marks: [{ kind: "grind", wide: 1.5 }, { kind: "grind", side: "spine", from: 70, wide: 3 }],
  },
  handle: {
    spine: [[-108, -8, 1], [-106, -12], [-86, -10.6], [-66, -12.6, 1], [-46, -13.6], [-22, -12.6, 1], [0, -10.5]],
    edge: [[-108, 8, 1], [-106, 12], [-86, 11.2], [-66, 13.4, 1], [-46, 14.6], [-22, 13.2, 1], [0, 10.5]],
    thick: 20, bevel: 5, material: "leather",
    marks: [{ kind: "ribs", from: -80, to: -8, z: [-40, 40], pitch: 4.2 }],
    areas: [spacer(-120, -88, "aluminium"), spacer(-88, -86, "rubber"), spacer(-86, -83, "coloured plastic"), spacer(-83, -80, "white plastic"), spacer(-8, -5, "white plastic"), spacer(-5, -2, "coloured plastic"), spacer(-2, 9, "rubber")],
    features: { gnawed: { area: [[-76, 5], [-66, 1], [-55, 6], [-54, 22], [-78, 22]] } },
  },
  blocks: [{ name: "guard", spine: [[3, -22], [9, -22]], edge: [[6, 27], [12, 27]], thick: 21, bevel: [10, 0.6], material: "brass", crisp: true }],
  story: [
    { cause: "stood", patch: "blade", from: [[10, -11], [20, -5], [31, -9], [44, -4]], deep: 5.5, spots: 1.2 },                        // left in its wet sheath, spine down
    { cause: "stood", patch: "blade", from: [[64, -8], [73, -2], [84, -5], [91, 0]], deep: 4.5, spots: 1.2 },
    { cause: "crevice", patch: "blade", from: "joint", reach: 9 },
    { cause: "rubbed", patch: "blade", on: "edge", wide: 1.6, as: "bright" },
    { cause: "crevice", patch: "guard", from: [[-4, 2], [19, 2]], reach: 12 },                                    // brass gone green against the leather
    { cause: "rubbed", patch: "handle", on: [[-44, 9], [-18, 9]], wide: 8, as: "grip" },                          // sweat where the fingers closed
    { cause: "knocked", patch: "handle", on: "butt", count: 7, size: 3, wide: 20 },
    { cause: "own", patch: "handle", begins: 0.4, paint: gnaw },                                                  // gnawed by mice for the salt
  ],
};
// The one mark written by hand: pale raw leather, scored by slanting tooth marks, with a dark rim.
function gnaw(c, q, t) {
  const e = t.far("gnawed")[0] * -1 - (1 - t.g) * 7 + (t.fbm(q.x / 3, q.y / 3, 1) - 0.5) * 7, tooth = Math.abs((((q.x * 0.8 + q.y * 0.7) / 1.7) % 1 + 1) % 1 - 0.5);
  c = t.mix(c, t.times(c, 0.4), t.crisp(e + 1.1));
  return t.mix(c, t.times(t.rgb("#d6a874"), tooth < 0.15 ? 0.6 : 0.88 + 0.2 * t.noise(q.x, q.y, 2)), t.crisp(e));
}
export default function make(step = "lowest", opts = {}) { return build(knife, step, opts); }
