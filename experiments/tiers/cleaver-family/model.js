import { build } from "/experiments/tiers/knives/family.js";

export const steps = ["lowest", "one up"];
export const knife = {
  name: "cleaver", texture: [512, 256], seed: 11,
  blade: {
    spine: [[3, 64], [-8, 12], [-8, -15], [176, -19]],
    edge: [[3, 64], [62, 67.5], [138, 64], [178, 54]],
    thick: [4, 4], colour: "#a0a5aa", holes: [[160, -3, 7.5]],
    marks: [{ kind: "grind", wide: 12 }, { kind: "stamp", at: [24, 2], size: [20, 11], rows: 2 }],
  },
  handle: {
    spine: [[-125, -9, 1], [-122, -15.5], [-46, -13.5], [-30, -13, 1], [0, -15]],
    edge: [[-125, 13, 1], [-122, 19], [-46, 13.5], [-30, 12.6, 1], [0, 14]],
    thick: 19, bevel: 5, made: "wood", colour: "#783e25",
    marks: [{ kind: "tang", wide: 3 }, { kind: "rivets", at: [[-22, 0], [-61, 0.5], [-99, 1.5]], r: 4.5, colour: "#d4a852" }],
  },
  wear: [
    { kind: "nicks", on: "blade", at: [[126, 10, 7.5], [94, 6, 3.5], [83, 9, 6], [50, 6, 3]] },     // chopped into bone
    { kind: "rust", on: "blade", at: [160, -3], reach: [16, 16] },                                    // it hung wet from its hole
    { kind: "rust", on: "blade", at: [106, -4], reach: [58, 11], lie: [22, 3] },                      // and the wet ran down the blade
    { kind: "rust", on: "blade", at: [0, 8], reach: [14, 22] },
    { kind: "scratches", on: "blade", at: [92, -18], reach: [44, 9] },                                // hammered on the spine
    { kind: "grime", on: "handle", at: [-55, 2], reach: [48, 13], lie: [16, 5], strength: 0.6 },      // the hand that held it
    { kind: "chipped", on: "handle", at: [-126, 2], reach: [10, 20], colour: "#b98a62" },             // the butt knocked pale
    { kind: "crack", on: "handle", from: [1, 1], to: [-46, 0], wide: 2 },
  ],
};
export default function make(step = "lowest", opts = {}) { return build(knife, step, opts); }
