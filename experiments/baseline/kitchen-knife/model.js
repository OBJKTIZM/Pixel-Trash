// The kitchen knife's lowest model, from the knives pass of the tiers experiment (experiments/tiers/kitchen-knife/, 2026-12-25):
// the same description, built by that experiment's knife generator. The address of the generator is the only change,
// so the page finds it online too. It has no "one step too far": the tiers experiment stops at the silhouette.
import { build } from "../../tiers/knives/family.js";

export const steps = ["lowest", "one up"];
export const knife = {
  name: "kitchen knife", texture: [512, 256], seed: 1,
  blade: {
    spine: [[-4, -21], [128, -22], [174, -18, 1], [206, -10]],
    edge: [[-4, 2], [2, 6, 1], [5, 25], [84, 23.5], [130, 18, 1], [170, 8.5], [193, -1, 1], [206, -10]],
    thick: [3, 1.4], colour: "#b9bfc5",
    marks: [{ kind: "grind", wide: 4.5 }, { kind: "stamp", at: [16, -10], size: [30, 8], rows: 2 }],
  },
  handle: {
    spine: [[-126, -16], [-119, -24], [1, -23]],
    edge: [[-126, 6], [-117, 11], [-96, 4], [-60, 9], [-20, 3], [1, 8]],
    thick: 17, bevel: 5, made: "wood", colour: "#8a4a28",
    marks: [{ kind: "tang", wide: 3 }, { kind: "rivets", at: [[-20, -10], [-60, -8], [-100, -8]], r: 4, colour: "#e2bc62" }],
  },
  wear: [
    { kind: "scratches", on: "blade", at: [70, 6], reach: [70, 20], lean: 0.6 },
    { kind: "rust", on: "blade", at: [212, -8], reach: [58, 26], hug: 0.55 },            // it stood tip down in the wet
    { kind: "nicks", on: "blade", at: [[72, 13, 4.5], [122, 9, 3.2]] },                   // it was used on bone and tins
    { kind: "grime", on: ["blade", "handle"], at: [0, 2], reach: [6, 34], lie: [4, 9], strength: 0.8 },   // what never got washed out of the joint
  ],
};
export default function make(step) { return step === "under" ? null : build(knife, "lowest"); }
