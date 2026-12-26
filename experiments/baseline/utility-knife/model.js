// The utility knife's lowest model, from the knives pass of the tiers experiment (experiments/tiers/utility-knife/, 2026-12-25):
// the same description, built by that experiment's knife generator. The address of the generator is the only change,
// so the page finds it online too. It has no "one step too far": the tiers experiment stops at the silhouette.
import { build } from "../../tiers/knives/family.js";

export const steps = ["lowest", "one up"];
export const knife = {
  name: "utility knife", texture: [512, 256], seed: 5,
  blade: {
    spine: [[-6, -10], [9, -10], [27, 9]],
    edge: [[-6, 9], [27, 9]],
    thick: [1.4, 1], colour: "#b9bfc5",
    marks: [{ kind: "grind", wide: 3 }],
  },
  handle: {
    spine: [[-143, 5], [-137, -5], [-109, -13], [-53, -16], [0, -11]],
    edge: [[-143, 9, 1], [-138, 13.5], [-119, 16], [-60, 12, 1], [-34, 9.5], [-21, 6], [-8, 12], [0, 10]],
    thick: 18, bevel: 4.5, made: "cast", colour: "#94999f", crisp: true,
    marks: [{ kind: "seam" }, { kind: "label", from: -131, to: -30, inset: 1.5, colour: "#f5c21f" }, { kind: "stamp", at: [-74, -5], size: [24, 8], rows: 2, colour: "#2a2724" }, { kind: "rivets", at: [[-84, 0]], r: 5, colour: "#c4c8cb", slot: true }],
  },
  blocks: [{ name: "slider", step: 1, spine: [[-52, -20], [-32, -19]], edge: [[-52, -11], [-32, -10]], thick: 9, bevel: 1.5, made: "cast", colour: "#3a3d42", marks: [{ kind: "ribs", from: -51, to: -33, z: [-30, 0], pitch: 3 }] }],
  wear: [
    { kind: "chipped", on: "handle", at: [-122, 0], reach: [17, 9], lie: [7, 6] },           // the label chipped off the end it was dropped on
    { kind: "grime", on: ["handle", "slider"], at: [-42, -16], reach: [21, 7] },   // thumb grease round the slider
    { kind: "rust", on: "blade", at: [1, -1], reach: [13, 14], hug: 0.2 },                 // damp from inside the body
  ],
};
// Turned end for end, so the blade points the way the detailed model's does and the picture's switch doesn't flip it.
export default function make(step) {
  if (step === "under") return null;
  const group = build(knife, "lowest");
  group.rotation.y = Math.PI;
  return group;
}
