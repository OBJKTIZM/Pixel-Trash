/* The old version had eleven boxes to type in. Here every value is a slider or a choice, and the spec writes itself. */
import { countMesh } from "../../app/viewer.js";
import { PRESETS, buildCan, ground, sizeOf } from "../../examples/lib/pilota-can.js";

const slider = (key, label, min, max, value, step = 1, unit = "") => ({ key, label, type: "slider", min, max, value, step, unit });
const least = (s) => Math.min(s.width, s.depth);
const corner = (s) => Math.min(s.corner, least(s));
const tin = (s) => buildCan({ ...PRESETS.fish, diameter: corner(s), stretch: [s.width - corner(s), s.depth - corner(s)], height: s.height, sides: s.sides, tab: s.tab, brand: s.brand, hue: s.hue, dents: s.dents, crush: s.crush, seed: s.seed });
const FIELDS = ["width", "depth", "height", "corner", "sides", "tab", "brand", "hue", "dents", "crush", "seed"];
const fit = (s) => (s.corner > least(s) ? { corner: least(s) } : null);

export default {
  title: "Spec is the source of truth",
  intro: "The sliders write the spec, and the tin is rebuilt from it every time.",
  about: "When the spec is the source, the model file is only an export: it can be thrown away and rebuilt at any time, in any format. Edits go into the spec, so nothing lives only in a file that was changed by hand.",
  notes: "A corner can't be wider than the tin, so that slider holds back by itself.",
  viewer: { pitch: 0.62, yaw: 0.35 },
  tools: [slider("width", "Width", 70, 140, 106, 1, "mm"), slider("depth", "Depth", 40, 90, 62, 1, "mm"), slider("height", "Height", 15, 60, 25, 1, "mm"), slider("corner", "Corner", 16, 90, 44, 2, "mm"), slider("sides", "Sides", 8, 40, 20, 4),
    { key: "tab", label: "Tab", type: "choice", value: "ring", options: ["ring", "stay", "none"] },
    { key: "brand", label: "Brand", type: "choice", value: "GULLMARSH", options: ["GULLMARSH", "BRINEKIN", "OLDWHARF"] },
    slider("hue", "Hue", 0, 359, 212), slider("dents", "Dents", 0, 6, 1), slider("crush", "Crush", 0, 0.6, 0, 0.05), slider("seed", "Seed", 1, 99, 5)].map((t) => ({ ...t, set: fit })),
  spec: (s) => [["fish-tin.spec"], [""], ...FIELDS.map((k) => [`${k}: ${k === "corner" ? corner(s) : s[k]}`, k === s.last])],
  views: (s) => { const object = tin(s); return [{ label: "Built from the spec", object, setup: ground, frame: { reach: 0.072, rise: 0.04 }, count: false }]; },
  numbers: (s, [v]) => { const n = countMesh(v.object); return [["Triangles", n.tris.toLocaleString()], ["Size in mm", sizeOf(v.object).join(" × ")]]; },
};
