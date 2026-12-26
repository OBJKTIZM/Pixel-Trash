import { build } from "/experiments/textures/kit/knives.js";

export const steps = ["lowest"];
export const ages = [0, 0.5, 1];

// The shape is experiments/tiers/steak-knife-family's, unchanged. The story is the hand-painted steak knife's.
export const knife = {
  name: "steak knife", texture: [512, 128], seed: 13, lived: "indoors",
  blade: {
    spine: [[-8, -8.5], [70, -8], [94, -8.6, 1], [118, -13]],
    edge: [[-8, 9], [2, 11], [80, 10.5], [103, 2.5], [118, -13]],
    thick: [1.8, 1.6], colour: "#a6abb0", teeth: { from: 4, to: 104, pitch: 3.4, deep: 1.5 },
    marks: [{ kind: "grind", wide: 5 }],
  },
  handle: {
    spine: [[-114, -3, 1], [-112, -8], [-62, -10.5], [0, -10]],
    edge: [[-114, 13, 1], [-112, 17], [-88, 11.5, 1], [-62, 10], [0, 11]],
    thick: 16, bevel: 4.5, material: "wood", colour: "#3c2a23",
    marks: [{ kind: "tang", wide: 2.4 } ],
    rivets: { at: [[-17, 0], [-52, 0], [-87, 1.5]], r: 3.5, material: "aluminium", colour: "#c6c7c3" },
  },
  story: [
    { cause: "heat", patch: "blade", from: "tip", reach: 58 },                                                    // the tip held in a fire to turn meat
    { cause: "dried", patch: "blade", from: "teeth", stretch: [0, 0.7], reach: 5, stuff: "food" },                // fat baked into the teeth
    { cause: "heat", patch: "handle", from: "joint", reach: 17 },                                                 // the end nearest the fire charred
    { cause: "aged", patch: "handle", from: "butt", share: 0.26, colour: "#a08a72" },                             // the butt dried out pale in the dishwasher
    { cause: "split", patch: "handle", from: [-114, 0], to: [-82, -3], wide: 1.6 },
    { cause: "split", patch: "handle", from: [-114, 8], to: [-90, 6], wide: 1.4 },
  ],
};
export default function make(step = "lowest", opts = {}) { return build(knife, step, opts); }
