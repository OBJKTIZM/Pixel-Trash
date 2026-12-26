import { build } from "/experiments/textures/kit/knives.js";

export const steps = ["lowest"];
export const ages = [0, 0.5, 1];

// The shape is experiments/tiers/putty-knife's, unchanged. The story is the scout model's and the old wear list's.
export const knife = {
  name: "putty knife", texture: [512, 256], seed: 4, lived: "indoors",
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
    thick: 22, bevel: 6, material: "wood", colour: "#bd8443",
    marks: [{ kind: "tang", wide: 2.6 }, { kind: "hole", at: [-91, 0], r: 3.6 }],
    rivets: { at: [[-60, 0], [-16, 0]], r: 4, material: "aluminium", colour: "#c9ccd0" },
  },
  story: [
    { cause: "dried", patch: "blade", at: [86, 5], size: 24, stuff: "plaster", as: "thick", way: [1, 0.12] },         // the last scoop, dried where it was scraped to
    { cause: "rubbed", patch: "blade", on: "edge", wide: 5, as: "bright" },                                       // the scraping edge kept clean
    { cause: "stood", patch: "blade", from: "joint", deep: 27 },                                                  // rinsed, and never dried at the neck
    { cause: "split", patch: "handle", from: [-105, 7], to: [-50, 8], wide: 2.6 },                                // hammered on the butt until it split
    { cause: "rubbed", patch: "handle", on: "butt", wide: 8 },
    { cause: "rubbed", patch: "handle", on: [[-60, -5], [-20, -6]], wide: 9, as: "grip" },                        // where the hand held it
  ],
};
export default function make(step = "lowest", opts = {}) { return build(knife, step, opts); }
