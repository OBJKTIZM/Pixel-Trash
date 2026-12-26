import { build } from "/experiments/tiers/knives/family.js";

export const steps = ["lowest", "one up"];
export const knife = {
  name: "snap-off cutter", texture: [512, 128], seed: 18,
  blade: {
    spine: [[140, -9], [177.6, -9]],
    edge: [[140, 9], [188, 9]],
    thick: [0.7, 0.7], colour: "#b4b9be",
    marks: [{ kind: "ribs", from: 158.9, to: 200, z: [-20, 20], pitch: 12.5, line: 1, lean: -0.58 }, { kind: "grind", wide: 2.4 }],
  },
  handle: {
    spine: [[0, -6], [2, -9, 1], [6, -10.8], [117, -11.8, 1], [124, -10.3, 1], [131, -11.9, 1], [136, -12], [150, -10.4]],
    edge: [[0, 6], [2, 9, 1], [6, 10.8], [117, 11.8, 1], [124, 10.3, 1], [131, 11.9, 1], [136, 12], [150, 10.4]],
    thick: 13, bevel: 2.6, made: "plastic", colour: "#f0b800",
    marks: [{ kind: "label", from: -5, to: 17, inset: -20, colour: "#232323" }, { kind: "label", from: 138, to: 160, inset: -20, colour: "#b4b8bb" }, { kind: "label", from: 24, to: 126, inset: 5.4, colour: "#33312f" }, { kind: "ribs", from: 110, to: 134, z: [7, 20], pitch: 4 }, { kind: "ribs", from: 110, to: 134, z: [-20, -7], pitch: 4 }],
  },
  blocks: [{ name: "slider", spine: [[92, -5.2], [116, -5.2]], edge: [[92, 5.2], [116, 5.2]], thick: 9.8, bevel: [1, 2.5], lift: 6, made: "plastic", colour: "#262626", crisp: true, marks: [{ kind: "ribs", from: 95, to: 114, z: [-20, 20], pitch: 3 }] }],
  wear: [
    { kind: "rust", on: "blade", at: [152, 0], reach: [9, 14] }, { kind: "rust", on: "blade", at: [168, 0], reach: [5, 13], lie: [4, 6], strength: 0.8 },   // damp in the score lines
    { kind: "grime", on: "handle", at: [104, 0], reach: [26, 11], lie: [8, 4], strength: 0.75 },      // thumb dirt round the slider
    { kind: "filler", on: "handle", at: [52, 0], reach: [4, 20], lie: [5, 9], colour: ["#d2d1cc", "#e4e3de"] }, { kind: "filler", on: "handle", at: [68, 6], reach: [12, 3], colour: ["#d2d1cc", "#e4e3de"] },   // white paint, smeared by a thumb
    { kind: "crack", on: "handle", from: [-1, -3], to: [17, 4], wide: 1.4 },
  ],
};
export default function make(step = "lowest", opts = {}) { return build(knife, step, opts); }
