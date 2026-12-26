import { build } from "/experiments/textures/kit/knives.js";

export const steps = ["lowest"];
export const ages = [0, 0.5, 1];

// The shape is experiments/tiers/snap-off-cutter-family's, unchanged. The story is the hand-painted snap-off cutter's.
export const knife = {
  name: "snap-off cutter", texture: [512, 128], seed: 18, lived: "indoors", aged: 0,
  blade: {
    spine: [[140, -9], [177.6, -9]],
    edge: [[140, 9], [188, 9]],
    thick: [0.7, 0.7], colour: "#b4b9be",
    marks: [{ kind: "ribs", from: 158.9, to: 200, z: [-20, 20], pitch: 12.5, line: 1, lean: -0.58 }, { kind: "grind", wide: 2.4 }],
  },
  handle: {
    spine: [[0, -6], [2, -9, 1], [6, -10.8], [117, -11.8, 1], [124, -10.3, 1], [131, -11.9, 1], [136, -12], [150, -10.4]],
    edge: [[0, 6], [2, 9, 1], [6, 10.8], [117, 11.8, 1], [124, 10.3, 1], [131, 11.9, 1], [136, 12], [150, 10.4]],
    thick: 13, bevel: 2.6, material: "coloured plastic", colour: "#f0b800",
    marks: [{ kind: "label", from: -5, to: 17, material: "rubber", colour: "#232323" }, { kind: "label", from: 138, to: 160, material: "bare steel", colour: "#b4b8bb" }, { kind: "label", from: 24, to: 126, inset: 5.4, colour: "#33312f" }, { kind: "ribs", from: 110, to: 134, z: [7, 20], pitch: 4 }, { kind: "ribs", from: 110, to: 134, z: [-20, -7], pitch: 4 }],
  },
  blocks: [{ name: "slider", spine: [[92, -5.2], [116, -5.2]], edge: [[92, 5.2], [116, 5.2]], thick: 9.8, bevel: [1, 2.5], lift: 6, material: "rubber", colour: "#262626", crisp: true, marks: [{ kind: "ribs", from: 95, to: 114, z: [-20, 20], pitch: 3 }] }],
  story: [
    { cause: "crevice", patch: "blade", from: [[153.7, -9], [164.1, 9]], reach: 3.5 },                              // damp in the score lines
    { cause: "crevice", patch: "blade", from: [[166.2, -9], [176.6, 9]], reach: 2.5 },
    { cause: "dried", patch: "blade", at: [184, 4], size: 6, stuff: "glue", specks: 0 },                          // gum from cutting tape
    { cause: "rubbed", patch: ["handle", "slider"], on: [[86, 0], [122, 0]], wide: 11, as: "grip" },              // thumb dirt round the slider
    { cause: "dried", patch: "handle", from: [[50, -14], [54, 14]], reach: 4, stuff: "paint", as: "thick" },                   // white wall paint, dripped across
    { cause: "dried", patch: "handle", from: [[55, -3], [76, -4]], reach: 3.4, stuff: "paint", as: "thick", specks: 0 },   // and pulled along by the thumb
    { cause: "split", patch: "handle", from: [-1, -3], to: [16, 4], wide: 1.6 },                                  // the cap cracked from snapping blades with it
  ],
};
export default function make(step = "lowest", opts = {}) { return build(knife, step, opts); }
