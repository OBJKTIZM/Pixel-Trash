import { build } from "/experiments/textures/kit/knives.js";

export const steps = ["lowest"];
export const ages = [0, 0.5, 1];

// The shape is experiments/tiers/paring-knife-family's, unchanged. The story is the hand-painted paring knife's.
export const knife = {
  name: "paring knife", texture: [512, 128], seed: 14, lived: "indoors",
  blade: {
    spine: [[-16, -8.5], [44, -8.8], [58, -6.6, 1], [67, -3], [84, 7]],
    edge: [[-16, 7], [2, 7.5], [4, 12.5], [71, 12], [84, 7]],
    thick: [1.6, 1],
    marks: [{ kind: "grind", wide: 2 }],
  },
  handle: {
    spine: [[-102, -5, 1], [-100, -8.5], [-50, -10.5], [0, -9]],
    edge: [[-102, 6, 1], [-100, 9.5], [-50, 11], [-22, 9.4, 1], [0, 8.5]],
    thick: 12.6, bevel: 4, material: "coloured plastic",
    marks: [{ kind: "seam" }],
  },
  story: [
    { cause: "stood", patch: "blade", from: "edge", deep: 10, begins: 0.1, as: "tide", colour: ["#8a8478", "#3e485c", "#5c545a", "#282c38", "#806242"] },   // fruit acid, up from the edge
    { cause: "rubbed", patch: "blade", on: "edge", wide: 2.6, as: "bright" },                                     // sharpened again since
    { cause: "outdoors", patch: "handle", from: "butt", reach: 48 },                                              // lay on a sunny window sill
    { cause: "heat", patch: "handle", from: [-90, 15], reach: 17 },                                               // against a stove ring
    { cause: "crevice", patch: ["blade", "handle"], from: "joint", reach: 4, as: "dirt" },
  ],
};
export default function make(step = "lowest", opts = {}) { return build(knife, step, opts); }
