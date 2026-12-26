import { build } from "/experiments/tiers/knives/family.js";

export const steps = ["lowest", "one up"];
export const knife = {
  name: "machete", texture: [512, 256], seed: 17,
  blade: {
    spine: [[0, -20], [396, -27], [424, -21, 1], [442, -9], [454, 8, 1], [455, 20]],
    edge: [[0, 16], [2, 24], [200, 33], [370, 47.5], [408, 48, 1], [432, 44], [448, 34, 1], [455, 20]],
    thick: [2.6, 2.6], colour: "#a6abb0",
    marks: [{ kind: "grind", wide: 4.4, from: 30 }],
  },
  handle: {
    spine: [[-137, 18], [-135, -4, 1], [-128, -14], [-112, -16.4, 1], [-66, -16.6], [-34, -15.6, 1], [8, -17]],
    edge: [[-137, 18], [-128, 27], [-116, 24, 1], [-103, 14.4], [-62, 18, 1], [-24, 15.4, 1], [8, 20]],
    thick: 22, bevel: 5.5, made: "wood", colour: "#b0672c",
    marks: [{ kind: "tang", wide: 3 }, { kind: "rivets", at: [[-14, 1], [-58, 0], [-102, -1]], r: 5, colour: "#d0d3d4" }, { kind: "hole", at: [-125, 5], r: 4.5 }],
  },
  wear: [
    { kind: "nicks", on: "blade", at: [[331, 12, 7], [281, 12, 6]] },
    { kind: "rust", on: "blade", at: [444, 10], reach: [74, 64], lie: [14, 12] },                      // stood nose down in a wet corner
    { kind: "rust", on: "blade", at: [330, 0], reach: [34, 22], lie: [5, 5], strength: 0.6 }, { kind: "rust", on: "blade", at: [4, 14], reach: [18, 14] },
    { kind: "grime", on: "blade", at: [262, 40], reach: [88, 22], lie: [16, 7], colour: ["#5c6a3a", "#2e3a20"] },   // sap from the last cutting
    { kind: "grime", on: "handle", at: [-40, 0], reach: [36, 16], lie: [18, 5], strength: 0.6 },
    { kind: "lost", on: "handle", at: [-102, -1], r: 5 }, { kind: "crack", on: "handle", from: [-134, -2], to: [-66, 0], wide: 3 },
  ],
};
export default function make(step = "lowest", opts = {}) { return build(knife, step, opts); }
