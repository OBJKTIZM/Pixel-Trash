import { build } from "/experiments/tiers/knives/family.js";

export const steps = ["lowest", "one up"];
export const knife = {
  name: "steak knife", texture: [512, 128], seed: 13,
  blade: {
    spine: [[-8, -8.5], [70, -8], [94, -8.6, 1], [118, -13]],
    edge: [[-8, 9], [2, 11], [80, 10.5], [103, 2.5], [118, -13]],
    thick: [1.8, 1.6], colour: "#a6abb0", teeth: { from: 4, to: 104, pitch: 3.4, deep: 1.5 },
    marks: [{ kind: "grind", wide: 5 }],
  },
  handle: {
    spine: [[-114, -3, 1], [-112, -8], [-62, -10.5], [0, -10]],
    edge: [[-114, 13, 1], [-112, 17], [-88, 11.5, 1], [-62, 10], [0, 11]],
    thick: 16, bevel: 4.5, made: "wood", colour: "#3c2a23",
    marks: [{ kind: "tang", wide: 2.4 }, { kind: "rivets", at: [[-17, 0], [-52, 0], [-87, 1.5]], r: 3.5, colour: "#c6c7c3" }],
  },
  wear: [
    { kind: "heat", on: "blade", from: 58, to: 112, lean: 0.4 },                                      // the tip left in a flame
    { kind: "scorch", on: "blade", at: [118, -10], reach: [16, 14], lie: [5, 4] },
    { kind: "food", on: "blade", at: [45, 12], reach: [40, 7], colour: "#6a3a1c" },                   // fat baked into the teeth
    { kind: "scorch", on: "handle", at: [2, 0], reach: [20, 18] },
    { kind: "grime", on: "handle", at: [-112, 4], reach: [28, 16], colour: ["#8a7460", "#a89480"], lie: [16, 3] },   // the butt dried out pale
    { kind: "crack", on: "handle", from: [-114, 0], to: [-82, -3], wide: 1.6 }, { kind: "crack", on: "handle", from: [-114, 8], to: [-90, 6], wide: 1.4 },
  ],
};
export default function make(step = "lowest", opts = {}) { return build(knife, step, opts); }
