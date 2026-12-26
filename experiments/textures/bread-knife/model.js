import { build } from "/experiments/textures/kit/knives.js";

export const steps = ["lowest"];
export const ages = [0, 0.5, 1];

// The shape is experiments/tiers/bread-knife-family's, unchanged. The story is the hand-painted bread knife's.
export const knife = {
  name: "bread knife", texture: [512, 256], seed: 12, lived: "indoors",
  blade: {
    spine: [[-10, -13], [184, -14], [197, -9.5], [203.5, -1]],
    edge: [[-10, 10], [2, 20], [196, 18], [201, 14.5, 1], [203.5, 9]],
    thick: [2, 1.6], colour: "#a4a9ae", teeth: { from: 8, to: 182, pitch: 12, deep: 4, shape: "scallop" },
    marks: [{ kind: "grind", wide: 6 }, { kind: "stamp", at: [16, -4], size: [28, 6] }],
  },
  handle: {
    spine: [[-126, -8, 1], [-123, -14], [-48, -12.5], [0, -14]],
    edge: [[-126, 12, 1], [-123, 18.5], [-85, 14, 1], [-48, 11], [0, 12.5]],
    thick: 17.5, bevel: 5, material: "wood", colour: "#b27c44",
    marks: [{ kind: "tang", wide: 2 } ],
    rivets: { at: [[-20, -1], [-60, -1], [-100, 1]], r: 4, gone: [1], material: "aluminium", colour: "#c4c5c1" },
  },
  story: [
    { cause: "dragged", patch: "blade", on: [[46, 5], [180, 5]], count: 14, long: 52, wide: 13, way: [1, 0.03] },                 // used to saw plasterboard
    { cause: "knocked", patch: "blade", hits: [[92, 19, 9, 2.5], [104, 19, 9, 2.5], [146, 18.5, 12, 6]], cut: 5 },   // the points worn flat, and one snapped
    { cause: "dried", patch: "blade", from: "teeth", stretch: [0.52, 1], reach: 10, stuff: "plaster", as: "thick" },
    { cause: "dried", patch: "handle", from: [[-96, 10], [-60, 10]], reach: 7, stuff: "plaster", as: "smear", colour: ["#cbc4b2", "#ded6c4", "#b0a68e"] },
    { cause: "stood", patch: "blade", from: "joint", deep: 14 },                                                  // wet plaster stood at the heel
    { cause: "split", patch: "handle", from: "rivet1", to: [-92, 1], wide: 3, lost: true },                       // from the hole of the rivet that went
  ],
};
export default function make(step = "lowest", opts = {}) { return build(knife, step, opts); }
