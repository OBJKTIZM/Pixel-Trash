// The plastic knife's lowest model, from the knives pass of the tiers experiment (experiments/tiers/plastic-knife/, 2026-12-25):
// the same description, built by that experiment's knife generator. The address of the generator is the only change,
// so the page finds it online too. It has no "one step too far": the tiers experiment stops at the silhouette.
import { build } from "../../tiers/knives/family.js";

export const steps = ["lowest", "one up"];
export const knife = {
  name: "plastic knife", texture: [512, 128], seed: 3,
  blade: {
    spine: [[-5, -4.5], [70, -5], [80, -4.2, 1], [89, -1.6], [97, 5.5]],
    edge: [[-5, 4.5], [7, 13], [82, 13], [93, 10.8], [96.4, 8.4, 1], [97, 5.5]],
    thick: [2.6, 1.6], made: "plastic", colour: "#cfcfc9",
    teeth: { from: 9, to: 81, pitch: 6, deep: 2.2 },
  },
  handle: {
    spine: [[-78, -3], [-75, -5], [1, -5]],
    edge: [[-78, 3], [-75, 5], [1, 5]],
    thick: 4.4, bevel: 1.6, made: "plastic", colour: "#cfcfc9",
  },
  blocks: [{ name: "rib", step: 1, spine: [[-70, -1.5], [-2, -1.5]], edge: [[-70, 1.5], [-2, 1.5]], thick: 6.4, bevel: 1, made: "plastic", colour: "#d4d4ce" }],
  wear: [
    { kind: "food", on: "blade", at: [46, 6], reach: [26, 8], lie: [12, 4] },             // sauce, thickest at the teeth it cut with
    { kind: "grime", on: "handle", at: [-76, 1], reach: [30, 9], lie: [16, 4], colour: "#8a6f4c", strength: 0.8 },   // trodden into the ground at the butt
  ],
};
export default function make(step) { return step === "under" ? null : build(knife, "lowest"); }
