import { build } from "/experiments/textures/kit/knives.js";

export const steps = ["lowest"];
export const ages = [0, 0.5, 1];

// The shape is experiments/tiers/pocket-knife-family's, unchanged. The story is the hand-painted pocket knife's.
export const knife = {
  name: "pocket knife", texture: [512, 128], seed: 15, lived: "outdoors", facing: 62,
  blade: {
    spine: [[1, -6.4], [40, -6.6], [57, -4.6, 1], [70, 1.6]],
    edge: [[1, 4], [10, 6.3], [28, 4.5], [52, 5], [62, 4.4, 1], [70, 1.6]],
    thick: [2.4, 2], colour: "#b4b9be", fold: 68,
    marks: [{ kind: "grind", wide: 1.7 }, { kind: "hole", at: [27, -3.4], r: 0.9, long: 7 }],
  },
  handle: {
    spine: [[-85, 1], [-80, -6.5], [-66, -8.7, 1], [-40, -10.4], [-14, -9.2, 1], [4, -7.8], [7, -5, 1], [8.5, 2]],
    edge: [[-85, 1], [-80, 8], [-40, 6.6], [2, 8.2], [8.5, 2]],
    thick: 11, bevel: 2.6, material: "bone", colour: "#c0201c",
    marks: [{ kind: "label", from: -15, to: 20, material: "bare steel", colour: "#b9b7ae" }, { kind: "label", from: -99, to: -69, material: "aluminium", colour: "#b9b7ae" }, { kind: "seam", side: "spine", from: -90, to: 9, wide: 1, colour: "#c79a3e" }, { kind: "seam", side: "edge", from: -82, to: 9, wide: 3 },
      ],
    rivets: [{ at: [[-42, -1]], r: 3, long: 2, material: "aluminium", colour: "#c9c7be" }, { at: [[-24, -1], [-60, 0]], r: 1.3, material: "brass", colour: "#d4a640" }, { at: [[0, 0]], r: 2.5, material: "bare steel", colour: "#c9c7be" }],
  },
  story: [
    { cause: "stood", patch: "blade", from: [0, 0], deep: 25 },                                                   // the pivot was never oiled, and rusted solid
    { cause: "stood", patch: "handle", from: [2, 1], deep: 13 },
    { cause: "crevice", patch: "handle", from: [[-15.5, -12], [-15.5, 12]], reach: 2.2, as: "dirt" },
    { cause: "rubbed", patch: "handle", on: "spine", stretch: [0.05, 0.9], wide: 5 },                           // the back rubbed pale by a pocket
    { cause: "knocked", patch: "handle", hits: [[-62, 6, 11], [-55, 8, 6]], colour: ["#c79a3e", "#5a0f0c"] },     // a corner of the red scale gone, brass under it
  ],
};
export default function make(step = "lowest", opts = {}) { return build(knife, step, opts); }
