import { build } from "/experiments/tiers/knives/family.js";

export const steps = ["lowest", "one up"];
export const knife = {
  name: "paring knife", texture: [512, 128], seed: 14,
  blade: {
    spine: [[-16, -8.5], [44, -8.8], [58, -6.6, 1], [67, -3], [84, 7]],
    edge: [[-16, 7], [2, 7.5], [4, 12.5], [71, 12], [84, 7]],
    thick: [1.6, 1], colour: "#a8adb2",
    marks: [{ kind: "grind", wide: 2 }],
  },
  handle: {
    spine: [[-102, -5, 1], [-100, -8.5], [-50, -10.5], [0, -9]],
    edge: [[-102, 6, 1], [-100, 9.5], [-50, 11], [-22, 9.4, 1], [0, 8.5]],
    thick: 12.6, bevel: 4, made: "plastic", colour: "#b21412",
    marks: [{ kind: "seam" }],
  },
  wear: [
    { kind: "grime", on: "blade", at: [38, 14], reach: [46, 10], lie: [14, 5], colour: ["#5a6478", "#3e485c"], strength: 0.85 },   // fruit acid, up from the edge
    { kind: "grime", on: "handle", at: [-102, 0], reach: [56, 26], lie: [20, 14], colour: ["#c4564e", "#cc7466"], strength: 0.9 },   // faded where the sun reached it
    { kind: "scorch", on: "handle", at: [-74, 13], reach: [15, 7], lie: [5, 3] },                     // laid on a hot stove ring
    { kind: "grime", on: ["blade", "handle"], at: [0, 0], reach: [2.5, 20], lie: [3, 5] },
  ],
};
export default function make(step = "lowest", opts = {}) { return build(knife, step, opts); }
