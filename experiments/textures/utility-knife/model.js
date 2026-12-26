import { build } from "/experiments/textures/kit/knives.js";

export const steps = ["lowest"];
export const ages = [0, 0.5, 1];

// The shape is experiments/tiers/utility-knife's, unchanged. The story is the scout model's and the old wear list's.
export const knife = {
  name: "utility knife", texture: [512, 256], seed: 5, lived: "indoors",
  blade: {
    spine: [[-6, -10], [9, -10], [27, 9]],
    edge: [[-6, 9], [27, 9]],
    thick: [1.4, 1], colour: "#b9bfc5",
    marks: [{ kind: "grind", wide: 3 }],
  },
  handle: {
    spine: [[-143, 5], [-137, -5], [-109, -13], [-53, -16], [0, -11]],
    edge: [[-143, 9, 1], [-138, 13.5], [-119, 16], [-60, 12, 1], [-34, 9.5], [-21, 6], [-8, 12], [0, 10]],
    thick: 18, bevel: 4.5, material: "aluminium", colour: "#94999f", crisp: true,
    marks: [{ kind: "seam" }, { kind: "label", from: -131, to: -30, inset: 1.5, colour: "#f5c21f" }, { kind: "stamp", at: [-74, -5], size: [24, 8], rows: 2, colour: "#2a2724" } ],
    rivets: { at: [[-84, 0]], r: 5, material: "aluminium", slot: true, colour: "#c4c8cb" },
  },
  blocks: [{ name: "slider", step: 1, spine: [[-52, -20], [-32, -19]], edge: [[-52, -11], [-32, -10]], thick: 9, bevel: 1.5, material: "aluminium", colour: "#3a3d42", marks: [{ kind: "ribs", from: -51, to: -33, z: [-30, 0], pitch: 3 }] }],
  story: [
    { cause: "knocked", patch: "handle", hits: [[-126, 2, 26], [-109, 7, 11], [-101, -3, 6]], colour: ["#94999f", "#7f8388"] },   // the label chipped off the end it was dropped on
    { cause: "rubbed", patch: ["handle", "slider"], on: [[-62, -15], [-22, -13]], wide: 10, as: "grip" },          // thumb grease round the slider
    { cause: "stood", patch: "blade", from: "joint", deep: 13 },                                                  // damp from inside the body
  ],
};
export default function make(step = "lowest", opts = {}) { return build(knife, step, opts); }
