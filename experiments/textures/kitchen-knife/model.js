import { build } from "/experiments/textures/kit/knives.js";

export const steps = ["lowest"];
export const ages = [0, 0.5, 1];

// The shape is experiments/tiers/kitchen-knife's, unchanged. The story is the scout model's and the old wear list's.
export const knife = {
  name: "kitchen knife", texture: [512, 256], seed: 1, lived: "indoors",
  blade: {
    spine: [[-4, -21], [128, -22], [174, -18, 1], [206, -10]],
    edge: [[-4, 2], [2, 6, 1], [5, 25], [84, 23.5], [130, 18, 1], [170, 8.5], [193, -1, 1], [206, -10]],
    thick: [3, 1.4], colour: "#b9bfc5",
    marks: [{ kind: "grind", wide: 4.5 }, { kind: "stamp", at: [16, -10], size: [30, 8], rows: 2 }],
  },
  handle: {
    spine: [[-126, -16], [-119, -24], [1, -23]],
    edge: [[-126, 6], [-117, 11], [-96, 4], [-60, 9], [-20, 3], [1, 8]],
    thick: 17, bevel: 5, material: "wood", colour: "#8a4a28",
    marks: [{ kind: "tang", wide: 3 } ],
    rivets: { at: [[-20, -10], [-60, -8], [-100, -8]], r: 4, material: "brass", colour: "#e2bc62" },
  },
  story: [
    { cause: "stood", patch: "blade", down: [1, 0.3], deep: 60 },                                                // it stood tip down in the wet
    { cause: "dragged", patch: "blade", on: [[14, 4], [130, 4]], count: 14, long: 44, wide: 14, way: [1, 0.12] },                 // years of a rough sponge
    { cause: "knocked", patch: "blade", hits: [[72, 23.5, 9, 4.5], [122, 19, 6, 3.2]], cut: 4 },                  // used on bone and tins
    { cause: "crevice", patch: ["blade", "handle"], from: "joint", reach: 5, as: "dirt" },                       // what never got washed out of the joint
    { cause: "rubbed", patch: "handle", on: [[-84, -7], [-34, -8]], wide: 12, as: "grip" },                       // the hand that held it
  ],
};
export default function make(step = "lowest", opts = {}) { return build(knife, step, opts); }
