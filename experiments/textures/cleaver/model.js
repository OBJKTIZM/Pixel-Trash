import { build } from "/experiments/textures/kit/knives.js";

export const steps = ["lowest"];
export const ages = [0, 0.5, 1];

// The shape is experiments/tiers/cleaver-family's, unchanged. The story is the hand-painted cleaver's.
export const knife = {
  name: "cleaver", texture: [512, 256], seed: 11, lived: "indoors",
  blade: {
    spine: [[3, 64], [-8, 12], [-8, -15], [176, -19]],
    edge: [[3, 64], [62, 67.5], [138, 64], [178, 54]],
    thick: [4, 4], holes: [[160, -3, 7.5]],
    marks: [{ kind: "grind", wide: 12 }, { kind: "stamp", at: [24, 2], size: [20, 11], rows: 2 }],
  },
  handle: {
    spine: [[-125, -9, 1], [-122, -15.5], [-46, -13.5], [-30, -13, 1], [0, -15]],
    edge: [[-125, 13, 1], [-122, 19], [-46, 13.5], [-30, 12.6, 1], [0, 14]],
    thick: 19, bevel: 5, material: "wood", colour: "#783e25",
    marks: [{ kind: "tang", wide: 3 }], rivets: { at: [[-22, 0], [-61, 0.5], [-99, 1.5]], r: 4.5, material: "brass" },
  },
  story: [
    { cause: "ran", patch: "blade", from: "hole1", down: [-1, 0.07], length: 130, wide: 20, runs: 8, ring: 8 },   // hung by its hole, handle down, in a damp room
    { cause: "crevice", patch: "blade", from: "joint", reach: 7 },                                              // the damp sat where the blade meets the wood
    { cause: "knocked", patch: "blade", on: "spine", stretch: [0.5, 0.86], count: 24, size: 3.2, wide: 8 },         // hammered on to split kindling
    { cause: "knocked", patch: "blade", hits: [[118, 66, 11, 8], [82, 68, 6, 3.5], [71, 68, 10, 6], [40, 67, 6, 3.5]], cut: 4 },   // chopped into bone and nails
    { cause: "rubbed", patch: "handle", on: [[-88, 0], [-30, 0]], wide: 15, as: "grip" },                         // the hand that held it
    { cause: "rubbed", patch: "handle", on: "butt", wide: 13 },                                                   // the butt used as a hammer
    { cause: "split", patch: "handle", from: [0, 1], to: [-46, 0], wide: 2.4 },                                   // through the front rivet
  ],
};
export default function make(step = "lowest", opts = {}) { return build(knife, step, opts); }
