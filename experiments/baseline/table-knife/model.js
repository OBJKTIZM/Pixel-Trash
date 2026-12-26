// The table knife's lowest model, from the knives pass of the tiers experiment (experiments/tiers/table-knife/, 2026-12-25):
// the same description, built by that experiment's knife generator. The address of the generator is the only change,
// so the page finds it online too. It has no "one step too far": the tiers experiment stops at the silhouette.
import { build } from "../../tiers/knives/family.js";

export const steps = ["lowest", "one up"];
export const knife = {
  name: "table knife", texture: [512, 128], seed: 2,
  blade: {
    spine: [[-6, -5], [119, -6.5], [127, -4.9, 1], [132, -1.3], [134, 3.8]],
    edge: [[-6, 5], [44, 7.3, 1], [84, 12.2], [116, 13.8], [125, 12.6, 1], [131, 9.4], [134, 3.8]],
    thick: [2.6, 1.8], colour: "#b9bfc5",
    marks: [{ kind: "stamp", at: [12, -2], size: [22, 3], rows: 1 }],
  },
  handle: {
    spine: [[-101, -4.5], [-97, -8.2], [-62, -8.2, 1], [-4, -5.4]],
    edge: [[-101, 6.5], [-97, 10.2], [-62, 10.2, 1], [-4, 7.4]],
    thick: 9, bevel: 3.4, made: "plastic", colour: "#d6c08a",
  },
  blocks: [{ name: "ferrule", step: 1, spine: [[-9, -7.4], [0, -6]], edge: [[-9, 9.4], [0, 8]], thick: 10, bevel: 2.4, made: "steel", colour: "#a8adb2" }],
  wear: [
    { kind: "scorch", on: "handle", at: [-104, 1], reach: [26, 15], hug: 0.35 },          // the end left against a hot pan
    { kind: "crack", on: "handle", from: [-103, 0], to: [-34, 3], wide: 2.2 },            // and the split that ran from it
    { kind: "rust", on: ["blade", "ferrule"], at: [3, 2], reach: [12, 10], hug: 0.25 },   // water held in the ferrule
    { kind: "food", on: "blade", at: [78, 4], reach: [27, 8], lie: [11, 5], colour: "#8c5a2a" },   // the last meal, never washed off
  ],
};
export default function make(step) { return step === "under" ? null : build(knife, "lowest"); }
