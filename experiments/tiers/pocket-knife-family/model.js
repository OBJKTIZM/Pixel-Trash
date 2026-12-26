import { build } from "/experiments/tiers/knives/family.js";

export const steps = ["lowest", "one up"];
export const knife = {
  name: "pocket knife", texture: [512, 128], seed: 15, facing: 62,
  blade: {
    spine: [[1, -6.4], [40, -6.6], [57, -4.6, 1], [70, 1.6]],
    edge: [[1, 4], [10, 6.3], [28, 4.5], [52, 5], [62, 4.4, 1], [70, 1.6]],
    thick: [2.4, 2], colour: "#b4b9be", fold: 68,
    marks: [{ kind: "grind", wide: 1.7 }, { kind: "hole", at: [27, -3.4], r: 0.9, long: 7 }],
  },
  handle: {
    spine: [[-85, 1], [-80, -6.5], [-66, -8.7, 1], [-40, -10.4], [-14, -9.2, 1], [4, -7.8], [7, -5, 1], [8.5, 2]],
    edge: [[-85, 1], [-80, 8], [-40, 6.6], [2, 8.2], [8.5, 2]],
    thick: 11, bevel: 2.6, made: "plastic", colour: "#c0201c",
    marks: [{ kind: "label", from: -15, to: 20, inset: -20, colour: "#b9b7ae" }, { kind: "label", from: -99, to: -69, inset: -20, colour: "#b9b7ae" }, { kind: "seam", side: "spine", from: -90, to: 9, wide: 1, colour: "#c79a3e" }, { kind: "seam", side: "edge", from: -82, to: 9, wide: 3 },
      { kind: "rivets", at: [[-42, -1]], r: 3, long: 2, colour: "#c9c7be" }, { kind: "rivets", at: [[-24, -1], [-60, 0]], r: 1.3, colour: "#d4a640" }, { kind: "rivets", at: [[0, 0]], r: 2.5, colour: "#c9c7be" }],
  },
  wear: [
    { kind: "rust", on: ["blade", "handle"], at: [3, 1], reach: [17, 9] },                            // the pivot was never oiled
    { kind: "chipped", on: "handle", at: [-62, 6], reach: [7, 5], colour: "#c79a3e" },               // a piece of the red scale gone, brass under it
    { kind: "grime", on: "handle", at: [-17, 0], reach: [4, 11], lie: [4, 5] },
  ],
};
export default function make(step = "lowest", opts = {}) { return build(knife, step, opts); }
