// The putty knife's lowest model, from the knives pass of the tiers experiment (experiments/tiers/putty-knife/, 2026-12-25):
// the same description, built by that experiment's knife generator. The address of the generator is the only change,
// so the page finds it online too. It has no "one step too far": the tiers experiment stops at the silhouette.
import { build } from "../../tiers/knives/family.js";

export const steps = ["lowest", "one up"];
export const knife = {
  name: "putty knife", texture: [512, 256], seed: 4,
  blade: {
    grind: "front",
    spine: [[-4, -10], [22, -10], [34, -17, 1], [54, -35], [62, -37.5, 1], [106, -37.5]],
    edge: [[-4, 10], [22, 10], [34, 17, 1], [54, 35], [62, 37.5, 1], [106, 37.5]],
    thick: [2.6, 1], colour: "#b4babf",
    marks: [{ kind: "grind", wide: 4 }, { kind: "stamp", at: [33, -5], size: [18, 7], rows: 2 }],
  },
  handle: {
    spine: [[-105, -9], [-99, -15], [-80, -17.5], [-50, -13.5], [3, -16]],
    edge: [[-105, 9], [-99, 15], [-80, 17.5], [-50, 13.5], [3, 16]],
    thick: 22, bevel: 6, made: "wood", colour: "#bd8443",
    marks: [{ kind: "tang", wide: 2.6 }, { kind: "rivets", at: [[-60, 0], [-16, 0]], r: 4, colour: "#c9ccd0" }, { kind: "hole", at: [-91, 0], r: 3.6 }],
  },
  wear: [
    { kind: "filler", on: "blade", at: [86, 5], reach: [19, 30], lie: [26, 4.5] },          // the last scoop, dried where it was scraped to
    { kind: "rust", on: "blade", at: [6, 0], reach: [24, 16], hug: 0.4 },                 // rinsed, and never dried at the neck
    { kind: "crack", on: "handle", from: [-105, 7], to: [-52, 8], wide: 2.4 },            // hammered on the butt until it split
    { kind: "grime", on: "handle", at: [-38, -9], reach: [26, 8], lie: [18, 4], strength: 0.55 },   // where the hand held it
  ],
};
export default function make(step) { return step === "under" ? null : build(knife, "lowest"); }
