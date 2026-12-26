import { build } from "/experiments/textures/kit/knives.js";

export const steps = ["lowest"];
export const ages = [0, 0.5, 1];

// The shape is experiments/tiers/table-knife's, unchanged. The story is the scout model's and the old wear list's.
export const knife = {
  name: "table knife", texture: [512, 128], seed: 2, lived: "indoors",
  blade: {
    spine: [[-6, -5], [119, -6.5], [127, -4.9, 1], [132, -1.3], [134, 3.8]],
    edge: [[-6, 5], [44, 7.3, 1], [84, 12.2], [116, 13.8], [125, 12.6, 1], [131, 9.4], [134, 3.8]],
    thick: [2.6, 1.8], colour: "#b9bfc5",
    marks: [{ kind: "stamp", at: [12, -2], size: [22, 3], rows: 1 }],
  },
  handle: {
    spine: [[-101, -4.5], [-97, -8.2], [-62, -8.2, 1], [-4, -5.4]],
    edge: [[-101, 6.5], [-97, 10.2], [-62, 10.2, 1], [-4, 7.4]],
    thick: 9, bevel: 3.4, material: "coloured plastic", colour: "#d6c08a",
  },
  blocks: [{ name: "ferrule", step: 1, spine: [[-9, -7.4], [0, -6]], edge: [[-9, 9.4], [0, 8]], thick: 10, bevel: 2.4, material: "bare steel", colour: "#a8adb2" }],
  story: [
    { cause: "heat", patch: "handle", from: "butt", reach: 24 },                                                 // the end left against a hot pan
    { cause: "split", patch: "handle", from: [-103, 0], to: [-34, 3], wide: 2.4 },                                // and the crack that ran from it
    { cause: "stood", patch: ["blade", "ferrule"], from: "joint", deep: 11, as: "crust" },                        // water held in the ferrule
    { cause: "stood", patch: "handle", from: [[-3, -14], [-3, 14]], deep: 8, spots: 0 },
    { cause: "dried", patch: "blade", from: [[60, 1], [96, 5]], reach: 11, stuff: "food", as: "smear", way: [1, 0.1] },                                     // the last meal, never washed off
  ],
};
export default function make(step = "lowest", opts = {}) { return build(knife, step, opts); }
