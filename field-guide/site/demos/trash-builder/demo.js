/* Trash builder, as a declaration. Nothing here says where anything goes. */
import { GLTFExporter } from "three/addons/exporters/GLTFExporter.js";
import { countMesh } from "../../app/viewer.js";
import { PRESETS, buildCan, canParams, ground, sizeOf } from "../../examples/lib/pilota-can.js";

const KEYS = ["diameter", "height", "sides", "neckIn", "ribs", "dents", "crush", "hue", "seed"];
const take = (p) => Object.fromEntries(KEYS.map((k) => [k, p[k]]));
const begin = { ...take(canParams(PRESETS.drink)), dents: 2, crush: 0.1, seed: 5 };
const can = ({ start, ...v }) => buildCan({ ...PRESETS[start], ...take(v), neckHigh: v.neckIn ? 5 + v.neckIn * 1.4 : 0, footHigh: start === "drink" ? Math.min(9, v.height * 0.1) : 0 });
const slider = (key, label, min, max, step = 1, unit = "") => ({ key, label, type: "slider", min, max, step, unit, value: begin[key] });

export default {
  title: "Trash builder",
  intro: "The sliders drive one can generator live. The download is a real GLB.",
  about: "A generator with sliders lets anyone make their own version of an item and take it away as a finished file. The sliders' limits keep the result within what the generator can build.",
  viewer: { pitch: 0.34 },
  tools: [
    { key: "start", label: "Start from", type: "choice", value: "drink", options: [["drink", "Drinks can"], ["food", "Food tin"]], set: (s) => take(canParams(PRESETS[s.start])) },
    slider("diameter", "Diameter", 50, 90, 1, "mm"), slider("height", "Height", 60, 140, 1, "mm"), slider("sides", "Sides", 6, 32),
    slider("neckIn", "Neck", 0, 12, 0.5, "mm"), slider("ribs", "Ribs", 0, 7), slider("dents", "Dents", 0, 6), slider("crush", "Crush", 0, 0.6, 0.05),
    slider("hue", "Label hue", 0, 359), slider("seed", "Seed", 1, 99),
    { key: "save", label: "Download GLB", type: "action", async run(s, say) {
      say("Making the file…");
      const o = can(s), bytes = await new GLTFExporter().parseAsync(o, { binary: true }), url = URL.createObjectURL(new Blob([bytes], { type: "model/gltf-binary" }));
      Object.assign(document.createElement("a"), { href: url, download: `can-seed-${s.seed}.glb` }).click();
      setTimeout(() => URL.revokeObjectURL(url), 10000);
      say(`${Math.round(bytes.byteLength / 1024).toLocaleString()} KB`);
    } },
  ],
  views: (s) => [{ label: s.start === "drink" ? "Drinks can" : "Food tin", object: can(s), setup: ground, frame: { reach: 0.055, rise: 0.076 }, count: false }],
  numbers: (s, [v]) => { const n = countMesh(v.object); return [["Triangles", n.tris.toLocaleString()], ["Vertices", n.verts.toLocaleString()], ["Size in mm", sizeOf(v.object).join(" × ")]]; },
};
