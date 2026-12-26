import { build } from "/experiments/tiers/knives/family.js";

export const steps = ["lowest", "one up"];
export const knife = {
  name: "bread knife", texture: [512, 256], seed: 12,
  blade: {
    spine: [[-10, -13], [184, -14], [197, -9.5], [203.5, -1]],
    edge: [[-10, 10], [2, 20], [196, 18], [201, 14.5, 1], [203.5, 9]],
    thick: [2, 1.6], colour: "#a4a9ae", teeth: { from: 8, to: 182, pitch: 12, deep: 4, shape: "scallop" },
    marks: [{ kind: "grind", wide: 6 }, { kind: "stamp", at: [16, -4], size: [28, 6] }],
  },
  handle: {
    spine: [[-126, -8, 1], [-123, -14], [-48, -12.5], [0, -14]],
    edge: [[-126, 12, 1], [-123, 18.5], [-85, 14, 1], [-48, 11], [0, 12.5]],
    thick: 17.5, bevel: 5, made: "wood", colour: "#b27c44",
    marks: [{ kind: "tang", wide: 2 }, { kind: "rivets", at: [[-20, -1], [-60, -1], [-100, 1]], r: 4, colour: "#c4c5c1" }],
  },
  wear: [
    { kind: "nicks", on: "blade", at: [[146, 12, 6]] },
    { kind: "scratches", on: "blade", at: [112, 6], reach: [74, 12], lean: 3 },
    { kind: "filler", on: "blade", at: [158, 14], reach: [54, 8], lie: [7, 4], colour: ["#d2cbba", "#e2dccd"] },   // used to saw plasterboard
    { kind: "filler", on: "handle", at: [-68, 16], reach: [34, 7], lie: [16, 3], colour: ["#cbc4b2", "#d8d2c2"] },
    { kind: "rust", on: "blade", at: [0, 2], reach: [22, 18] },
    { kind: "grime", on: "handle", at: [2, 0], reach: [16, 18] },                                     // water stood in the joint
    { kind: "lost", on: "handle", at: [-20, -1], r: 4 },                                              // the front rivet fell out
    { kind: "crack", on: "handle", from: [1, -2], to: [-92, 1], wide: 2.6 },
  ],
};
export default function make(step = "lowest", opts = {}) { return build(knife, step, opts); }
