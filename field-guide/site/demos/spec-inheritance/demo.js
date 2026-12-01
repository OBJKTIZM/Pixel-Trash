/* Spec inheritance: a soda can spec and an energy drink spec that lists only what differs, with the merged result. */
import { ground, sizeOf } from "../../examples/lib/pilota-can.js";
import { buildDrink } from "../../examples/lib/b05-cans.js";

const START = {
  parent: { diameter: 66, height: 115, neck: 5.5, sides: 16, lid: "stay tab", art: "citrus", name: "ZINDARO", hue: 16, dents: 1, crush: 0 },
  child: { diameter: 53, height: 134, art: "bolt", name: "HYXORA", hue: 84 },
};
const FIELDS = Object.keys(START.parent);
// The whole idea: the child's values replace the parent's, and everything else comes through.
const merge = (parent, child) => ({ ...parent, ...child });
let spec = structuredClone(START);

const model = (s) => buildDrink({
  diameter: s.diameter, height: s.height, neckIn: s.neck, neckHigh: 4 + s.neck * 1.6, sides: s.sides,
  art: s.art, name: s.name, hue: s.hue, dents: s.dents, crush: s.crush, seed: 6, tab: s.lid === "stay tab" ? "stay" : "none",
});
const window_ = (label, s) => { const object = model(s); return { label, object, setup: ground, frame: { reach: 0.043, rise: 0.072 }, note: `${sizeOf(object).join(" × ")} mm` }; };
const values = (s) => (s.edit === "parent" ? spec.parent : merge(spec.parent, spec.child));
const write = (key) => (s) => { spec[s.edit][key] = s[key]; };      // moving a slider for the child overrides that field
const slider = (key, label, min, max, step, unit) => ({ key, label, type: "slider", min, max, step, unit, value: START.parent[key], set: write(key) });
const choice = (key, label, options) => ({ key, label, type: "choice", options, value: START.parent[key], set: write(key) });

export default {
  title: "Spec inheritance",
  intro: "The energy can's spec names a parent and lists only its own differences. Both cans are built from the result. Click a marked line to inherit it again.",
  about: "A child spec names a parent and lists only what differs, so a change to the parent reaches every child that hasn't overridden it. That keeps a family consistent and its specs short. A field the child sets itself stays put, even when it matches the parent's value.",
  notes: "Seed 6 sets where dents land, and neither spec changes it.",
  viewer: { pitch: 0.34 },
  tools: [
    { key: "edit", label: "Change", type: "choice", value: "parent", options: [["parent", "Soda can"], ["child", "Energy can"]], set: (s) => ({ ...values(s) }) },
    slider("diameter", "Diameter", 50, 80, 1, "mm"), slider("height", "Height", 85, 150, 1, "mm"), slider("neck", "Neck", 2, 9, 0.5, "mm"), slider("sides", "Sides", 6, 28, 1),
    choice("lid", "Lid", ["stay tab", "no tab"]), choice("art", "Artwork", ["citrus", "bolt", "burst", "quiet"]), choice("name", "Brand", ["ZINDARO", "HYXORA", "PELLOVA"]),
    slider("hue", "Hue", 0, 359, 1), slider("dents", "Dents", 0, 5, 1), slider("crush", "Crush", 0, 0.5, 0.05),
    { key: "reset", label: "Start over", type: "action", run: (s, say, change) => { spec = structuredClone(START); change({ ...values(s) }); } },
  ],
  spec: (s) => [
    ["soda-can.spec"], [""], ...FIELDS.map((k) => [`${k}: ${spec.parent[k]}`]),
    [""], ["energy-can.spec"], [""], ["extends: soda-can"],
    ...FIELDS.filter((k) => k in spec.child).map((k) => [`${k}: ${spec.child[k]}`, true, (state) => { delete spec.child[k]; return state.edit === "child" ? { [k]: spec.parent[k] } : {}; }]),
  ],
  views: () => [window_("Soda can", spec.parent), window_("Energy can", merge(spec.parent, spec.child))],
  numbers: () => [["Fields in the child", `${Object.keys(spec.child).length} of ${FIELDS.length}`], ["From the parent", FIELDS.length - Object.keys(spec.child).length]],
  table: () => ({ head: ["Field", "Soda can", "Energy can, merged"], rows: FIELDS.map((k) => [k, spec.parent[k], k in spec.child ? { mark: spec.child[k] } : spec.parent[k]]) }),
};
