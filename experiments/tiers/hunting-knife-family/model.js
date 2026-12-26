import { build } from "/experiments/tiers/knives/family.js";

export const steps = ["lowest", "one up"];
export const knife = {
  name: "hunting knife", texture: [512, 256], seed: 16,
  blade: {
    spine: [[-2, -10], [4, -12], [70, -12.6], [84, -9.6, 1], [98, -5.6], [129, -2.2]],
    edge: [[-2, 10], [4, 13.4], [86, 14.4], [100, 12.8, 1], [112, 9.8], [122, 4.6, 1], [129, -2.2]],
    thick: [4, 2.6], colour: "#b0b5ba",
    marks: [{ kind: "grind", wide: 1.5 }, { kind: "grind", side: "spine", from: 70, wide: 3 }],
  },
  handle: {
    spine: [[-108, -8, 1], [-106, -12], [-86, -10.6], [-66, -12.6, 1], [-46, -13.6], [-22, -12.6, 1], [0, -10.5]],
    edge: [[-108, 8, 1], [-106, 12], [-86, 11.2], [-66, 13.4, 1], [-46, 14.6], [-22, 13.2, 1], [0, 10.5]],
    thick: 20, bevel: 5, made: "plastic", colour: "#7c4226",
    marks: [{ kind: "ribs", from: -80, to: -8, z: [-40, 40], pitch: 4.2 }, { kind: "label", from: -120, to: -88, inset: -20, colour: "#b9bcbe" }, { kind: "label", from: -88, to: -86, inset: -20, colour: "#1d1a19" }, { kind: "label", from: -86, to: -83, inset: -20, colour: "#b3261e" }, { kind: "label", from: -83, to: -80, inset: -20, colour: "#e4dfd0" }, { kind: "label", from: -8, to: -5, inset: -20, colour: "#e4dfd0" }, { kind: "label", from: -5, to: -2, inset: -20, colour: "#b3261e" }],
  },
  blocks: [{ name: "guard", spine: [[3, -22], [9, -22]], edge: [[6, 27], [12, 27]], thick: 21, bevel: [10, 0.6], made: "steel", colour: "#d0a03c", crisp: true }],
  wear: [
    { kind: "rust", on: "blade", at: [30, -5], reach: [17, 9] }, { kind: "rust", on: "blade", at: [80, -4], reach: [15, 8] }, { kind: "rust", on: "blade", at: [58, 0], reach: [6, 5] },   // left in its wet sheath
    { kind: "grime", on: "guard", at: [8, 2], reach: [9, 14], colour: ["#7da58a", "#4f8470"] },       // brass gone green where the leather touched it
    { kind: "grime", on: "handle", at: [-30, 9], reach: [18, 9] },
    { kind: "chipped", on: "handle", at: [-66, 9], reach: [14, 11], colour: "#c39a72" },              // gnawed by mice for the salt
  ],
};
export default function make(step = "lowest", opts = {}) { return build(knife, step, opts); }
