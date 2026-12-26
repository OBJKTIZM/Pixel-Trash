import { build } from "/experiments/textures/kit/knives.js";

export const steps = ["lowest"];
export const ages = [0, 0.5, 1];

// The shape is experiments/tiers/plastic-knife's, unchanged. The story is the scout model's and the old wear list's.
export const knife = {
  name: "plastic knife", texture: [512, 128], seed: 3, lived: "outdoors",
  blade: {
    spine: [[-5, -4.5], [70, -5], [80, -4.2, 1], [89, -1.6], [97, 5.5]],
    edge: [[-5, 4.5], [7, 13], [82, 13], [93, 10.8], [96.4, 8.4, 1], [97, 5.5]],
    thick: [2.6, 1.6], material: "white plastic", colour: "#cfcfc9",
    teeth: { from: 9, to: 81, pitch: 6, deep: 2.2 },
  },
  handle: {
    spine: [[-78, -3], [-75, -5], [1, -5]],
    edge: [[-78, 3], [-75, 5], [1, 5]],
    thick: 4.4, bevel: 1.6, material: "white plastic", colour: "#cfcfc9",
  },
  blocks: [{ name: "rib", step: 1, spine: [[-70, -1.5], [-2, -1.5]], edge: [[-70, 1.5], [-2, 1.5]], thick: 6.4, bevel: 1, material: "white plastic", colour: "#d4d4ce" }],
  story: [
    { cause: "dried", patch: "blade", from: [[34, 11], [66, 10]], reach: 11, stuff: "food", as: "smear", way: [1, -0.15], colour: ["#c4562e", "#a23c1e", "#7a2c18"] },   // sauce, thickest at the teeth it cut with
    { cause: "stood", patch: ["handle", "rib"], down: [-1, 0.6], ground: 81, deep: 30, as: "tide" },                       // trodden into the ground at the butt
    { cause: "knocked", patch: "blade", hits: [[59, 13, 7, 4]], cut: 3 },                                         // two teeth snapped off
    { cause: "dragged", patch: ["handle", "rib"], on: [[-50, 0], [-6, 0]], count: 12, long: 16, wide: 9 },        // scuffed along the road
  ],
};
export default function make(step = "lowest", opts = {}) { return build(knife, step, opts); }
