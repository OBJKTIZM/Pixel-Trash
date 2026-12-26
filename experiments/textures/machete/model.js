import { build } from "/experiments/textures/kit/knives.js";

export const steps = ["lowest"];
export const ages = [0, 0.5, 1];

// The shape is experiments/tiers/machete-family's, unchanged. The story is the hand-painted machete's.
export const knife = {
  name: "machete", texture: [512, 256], seed: 17, lived: "outdoors",
  blade: {
    spine: [[0, -20], [396, -27], [424, -21, 1], [442, -9], [454, 8, 1], [455, 20]],
    edge: [[0, 16], [2, 24], [200, 33], [370, 47.5], [408, 48, 1], [432, 44], [448, 34, 1], [455, 20]],
    thick: [2.6, 2.6],
    marks: [{ kind: "grind", wide: 4.4, from: 30 }],
  },
  handle: {
    spine: [[-137, 18], [-135, -4, 1], [-128, -14], [-112, -16.4, 1], [-66, -16.6], [-34, -15.6, 1], [8, -17]],
    edge: [[-137, 18], [-128, 27], [-116, 24, 1], [-103, 14.4], [-62, 18, 1], [-24, 15.4, 1], [8, 20]],
    thick: 22, bevel: 5.5, material: "wood",
    marks: [{ kind: "tang", wide: 3 }, { kind: "hole", at: [-125, 5], r: 4.5 }], rivets: { at: [[-14, 1], [-58, 0], [-102, -1]], r: 5, material: "aluminium" },
  },
  story: [
    { cause: "stood", patch: "blade", down: [1, -0.26], deep: 104 },                                             // left nose down in wet ground
    { cause: "crevice", patch: "blade", from: "joint", reach: 14 },
    { cause: "dried", patch: "blade", from: "edge", stretch: [0.26, 0.86], reach: 34, stuff: "sap", as: "smear" },              // sap from the last cutting
    { cause: "rubbed", patch: "blade", on: "edge", stretch: [0.1, 0.8], wide: 4, as: "bright" },                  // whetted since
    { cause: "knocked", patch: "blade", hits: [[331, 44, 16, 8], [281, 40, 14, 7]], cut: 6 },                     // fence wire
    { cause: "rubbed", patch: "handle", on: [[-70, 4], [-24, 4]], wide: 13, as: "grip" },
    { cause: "split", patch: "handle", from: "rivet3", to: [-56, 1], wide: 3.4, both: true, lost: true },                       // from the hole of the rivet that went
  ],
};
export default function make(step = "lowest", opts = {}) { return build(knife, step, opts); }
